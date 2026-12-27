const $ = (id) => document.getElementById(id);
const names = { a: "Asha", b: "Noor" };
const log = [],
  received = new Set();
let online = false,
  attempts = 0,
  duplicates = 0,
  selected;
function el(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}
function deliver(m) {
  if (!online) return;
  attempts++;
  if (received.has(m.id)) {
    duplicates++;
  } else {
    received.add(m.id);
    m.wait = Math.round(performance.now() - m.sent);
  }
  if ($("drop").checked) {
    $("drop").checked = false;
  } else m.ack = true;
}
function send(from, text) {
  if (!text.trim()) return;
  selected = {
    id: log.length + 1,
    from,
    text: text.trim(),
    sent: performance.now(),
    ack: false,
  };
  log.push(selected);
  deliver(selected);
  render();
}
function status(m) {
  if (m.ack) return "Confirmed";
  if (received.has(m.id)) return "Receipt lost";
  return "Queued";
}
function trace() {
  const m = selected;
  $("timeline").replaceChildren();
  if (!m) return;
  const done = received.has(m.id);
  const wait = done ? m.wait : Math.round(performance.now() - m.sent);
  const stages = [8, wait, done ? 12 : 0, m.ack ? 6 : 0];
  const longest = Math.max(...stages);
  $("summary").textContent =
    "Packet #" +
    m.id +
    " · " +
    status(m) +
    " · " +
    stages.reduce((a, b) => a + b) +
    " ms " +
    (done ? "through delivery and available receipt" : "so far");
  ["Enqueue", "Offline wait", "Delivery", "Receipt"].forEach((name, i) => {
    const cell = el("div", name);
    if (stages[i] === longest) cell.className = "slow";
    cell.append(el("b", stages[i] ? stages[i] + " ms" : i > 1 ? "—" : "0 ms"));
    $("timeline").append(cell);
  });
}
function render() {
  $("state").textContent = online ? "● ONLINE" : "○ OFFLINE";
  $("link").textContent = online ? "Disconnect Noor" : "Reconnect Noor";
  $("link").setAttribute("aria-pressed", online);
  $("events").replaceChildren();
  for (const user of ["a", "b"]) {
    const chat = $(user);
    chat.replaceChildren();
    for (const m of log) {
      const own = user === m.from;
      if (!own && !received.has(m.id)) continue;
      const bubble = el("li", m.text);
      if (own) bubble.className = "mine";
      bubble.append(
        el("small", "#" + m.id + " · " + (own ? status(m) : names[m.from])),
      );
      chat.append(bubble);
    }
    chat.scrollTop = chat.scrollHeight;
  }
  for (const m of log) {
    const button = el("button", "#" + m.id + " · " + status(m));
    button.setAttribute("aria-pressed", m === selected);
    button.onclick = () => {
      selected = m;
      render();
      $("events").children[m.id - 1].focus();
    };
    $("events").append(button);
  }
  const pending = log.filter((m) => !m.ack).length;
  $("stats").textContent =
    "Pending " +
    pending +
    " / Delivered " +
    received.size +
    " / Attempts " +
    attempts +
    " / Duplicates blocked " +
    duplicates;
  $("note").textContent = !online
    ? "Noor is offline. Messages stay queued locally on either device."
    : pending
      ? "Delivery succeeded but a receipt went missing. Replay to retry."
      : "All messages confirmed. Replay to test duplicate detection.";
  trace();
}
for (const [form, user] of [
  ["asha", "a"],
  ["noor", "b"],
]) {
  $(form).onsubmit = (e) => {
    e.preventDefault();
    const field = $(form).querySelector("input");
    send(user, field.value);
    field.value = "";
  };
}
$("link").onclick = () => {
  online = !online;
  if (online) log.filter((m) => !m.ack).forEach(deliver);
  render();
};
$("replay").onclick = () => {
  log.forEach(deliver);
  render();
  if (!online)
    $("note").textContent =
      "Replay paused. Reconnect Noor to deliver pending messages.";
};
function reset() {
  log.length = 0;
  received.clear();
  attempts = duplicates = 0;
  $("drop").checked = false;
  $("asha").reset();
  $("noor").reset();
  online = true;
  send("a", "Ready to test the link?");
  send("b", "Going offline now.");
  online = false;
  render();
}
$("reset").onclick = reset;
setInterval(() => {
  if (selected && !received.has(selected.id)) trace();
}, 250);
reset();
