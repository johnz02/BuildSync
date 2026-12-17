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
        l = (s) => p.locator(s).first();
      await click("Month");
      await click("Next month");
      assert.match(await l(".monthNav").innerText(), /January 2027/);
      await click("Previous month");
      await click("Today");
      await p.screenshot({ path: "month" + width + ".png", fullPage: true });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p
        .locator(".agendaRow")
        .filter({ hasText: "Joint setting" })
        .locator("button")
        .first()
        .click();
      assert.match(await l(".drawer .stageMeter").innerText(), /40%/);
      await p.locator(".step input").first().fill("2026-12-17T09:30");
      await click("Save assignments & times");
      await click("Start stage");
      assert.match(await l(".drawer").innerText(), /Started/);
      await click("Done");
      assert.match(await l(".drawer .stageMeter").innerText(), /60%/);
      await l(".drawer h2 button").click();
      assert.match(await l(".dayPlan").innerText(), /09:30/);
      await click("List");
      await l("header select").selectOption("5");
      await click("Month");
      assert(
        !/Metal framing|Sanding|Plasterboard fixing/.test(
          await l(".monthBoard").innerText(),
        ),
      );
      await click("中文");
      assert.match(await l(".monthNav").innerText(), /2026年12月/);
      assert.deepEqual(errors, []);
      console.log("PASS calendar", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
