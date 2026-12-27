const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
(async () => {
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    for (const width of [1366, 390, 320]) {
      const page = await browser.newPage({
        offline: true,
        viewport: { width, height: width === 320 ? 640 : 844 },
        isMobile: width < 500,
        hasTouch: width < 500,
      });
      const errors = [];
      page.setDefaultTimeout(45000);
      page.on("pageerror", (e) => errors.push(e.message));
      const $ = (s) => page.locator(s);
      const text = (s) => $(s).innerText();
      const go = (s) => (width < 500 ? $(s).tap() : $(s).click());
      const fit = async () =>
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "Overflow at " + width,
        );
      await page.goto(pathToFileURL(resolve(__dirname, "index.html")).href);
      await fit();
      if (process.env.CAPTURE)
        await page.screenshot({
          path: resolve(process.env.CAPTURE, width + ".png"),
          fullPage: true,
        });
      assert.equal(await $("#b li").count(), 2);
      await go("#asha button");
      assert.equal(await $("#b li").count(), 2);
      await go("#replay");
      assert.match(await text("#note"), /paused/);
      await go("#drop");
      await go("#link");
      assert.equal(await $("#b li").count(), 3);
      assert.match(await text("#stats"), /Pending 1/);
      await go("#replay");
      assert.equal(await $("#b li").count(), 3);
      assert.match(await text("#stats"), /Pending 0.*Duplicates blocked 3/);
      await go("#link");
      await $("#noor input").fill("<b>hello</b>");
      await go("#noor button");
      assert.equal(await $("#a li").count(), 3);
      await go("#link");
      assert.equal(await $("#a li").count(), 4);
      assert.equal(await $("#a li b").count(), 0);
      assert.match(await text("#a"), /<b>hello/);
      await go("#events button:first-child");
      assert.match(await text("#summary"), /#1 /);
      await go("#reset");
      assert.equal(await $("#b li").count(), 2);
      await fit();
      assert.deepEqual(errors, []);
      await page.close();
      console.log("PASS", width);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
