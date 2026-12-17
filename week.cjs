const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    for (const width of [1440, 375]) {
      const p = await b.newPage({
        locale: "en-AU",
        viewport: { width, height: 900 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.clock.install({ time: new Date("2026-12-17T04:00:00Z") });
      await p.goto(
        process.env.BUILDSYNC_TEST_URL ||
          require("url").pathToFileURL(
            require("path").resolve("dist/index.html"),
          ).href,
      );
      p.setDefaultTimeout(4000);
      const click = (name) =>
          p.getByRole("button", { name, exact: true }).first().click(),
        row = (name) => p.locator(".wkRow").filter({ hasText: name });
      await click("Week");
      assert.equal(await row("Lakeside").locator(".wkSlot").count(), 5);
      assert.equal(await row("Riverside").locator(".wkSlot").count(), 2);
      await click("Next week");
      assert.equal(await row("Riverside").locator(".wkSlot").count(), 3);
      await click("Today");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: "week" + width + ".png" });
      await row("Lakeside").locator(".wkSlot").first().click();
      assert.equal(await p.locator(".drawer .step").count(), 5);
      await p.locator(".drawer h2 button").click();
      await p.locator("header select").selectOption("2");
      await click("Week");
      await row("West End").locator(".wkName button").first().click();
      await p.locator(".drawer input[type=date]").first().fill("2026-12-31");
      assert.equal(
        await p.locator(".drawer input[type=date]").last().inputValue(),
        "2027-01-04",
      );
      await p.locator(".drawer h2 button").click();
      await p.locator("header select").selectOption("5");
      await click("Week");
      assert.equal(await row("Lakeside").locator(".wkSlot").count(), 2);
      assert.deepEqual(errors, []);
      console.log("PASS week", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
