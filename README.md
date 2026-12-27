# System Design Labs

**If the message arrived but its receipt disappeared, is it safe to retry?**

[Open the delivery lab](https://codewithimanshu.github.io/system-design-labs/) · [The Build Room](https://codewithimanshu.github.io/codewithimanshu/)

![Two chat clients with delivery trace](preview.png)

Open `index.html` locally. The two clients share a simulated network inside one browser tab. No server or account is required. Refreshing the page clears the session.

## Break the connection

1. Noor starts offline. Send the prefilled message from Asha. Only Asha should have a third bubble.
2. Wait a second. Turn on **Drop the next receipt** and reconnect Noor. Both clients should now have three messages, but one packet is still pending.
3. Choose **Replay all**. Six attempts have produced three distinct deliveries. Three duplicate attempts were blocked. The missing receipt has arrived.
4. Select packet 3. Compare the time spent waiting offline with the time spent delivering.
5. Disconnect Noor. Send a reply from Noor and a second message from Asha. Reconnect and check their order. Reset to restore the original two packets.

## What the model keeps

| State | Why it exists |
| --- | --- |
| `log` | One ordered record per original send. Every replay uses the same ID. |
| `received` | The simulated recipients record an ID before sending a receipt. A retry skips the insert and can still acknowledge the ID. |
| `ack` | Lets the sender stop retrying even if the first receipt never arrived. |
| `wait` | Elapsed real time between creating a packet and its first delivery. |

In `network.js`, reconnect retries pending records in insertion order. Manual replay intentionally resends the entire log, including confirmed entries. Received counts are unique packets across both recipients. Attempts count calls that reach the simulated receiver. The trace shows the first wait and the current receipt state. Enqueue, delivery and receipt costs are illustrative constants. Retry delays are excluded.

## Take it further

This one-tab model has no durable storage, authentication or real transport. It illustrates idempotent processing under redelivery. In a multi-client version, try replacing the sequence counter with a sender ID plus a persistent sequence. Store the message and its deduplication key together. Crash the receiver after storing but before sending a receipt, then replay and count visible bubbles.

## Verify

With Node.js 22 and npm installed, run from the checkout.

```sh
npm install
npx playwright install chromium
npm test
```

The browser suite exercises offline sends, replay, dropped receipts, two-way chat, literal text handling and reset on desktop and two mobile viewport sizes.

## Himanshu Kumar

[GitHub](https://github.com/codewithimanshu) · [LinkedIn](https://www.linkedin.com/in/codewithimanshu) · [Instagram](https://instagram.com/codewithimanshu)
