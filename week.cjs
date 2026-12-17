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
      const job = p.locator(".jobRow").filter({ hasText: "West End" });
      const status = job.locator(".directStatus");
      await status.selectOption("hold");
      assert.equal(
        await status.locator("option:checked").innerText(),
        "On hold",
      );
      await status.selectOption("active");
      if (width < 768) await p.locator(".menuToggle").first().click();
      await p.locator("aside>button").nth(2).click();
      await p.locator("div.log").first().click();
      assert.equal(await p.locator(".drawer").count(), 0);
      if (width < 768) await p.locator(".menuToggle").first().click();
      await p.locator("aside>button").first().click();
      await click("Week");
      assert.equal(
        await row("Lakeside")
          .locator(".wkSlot")
          .first()
          .getAttribute("data-days"),
        "5",
      );
      assert.equal(
        await row("Riverside")
          .locator(".wkSlot")
          .first()
          .getAttribute("data-days"),
        "2",
      );
      await click("Next week");
      assert.equal(
        await row("Riverside")
          .locator(".wkSlot")
          .first()
          .getAttribute("data-days"),
        "3",
      );
      await click("Today");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: "week" + width + ".png" });
      await row("Lakeside").locator(".wkSlot").first().click();
      assert.equal(await p.locator(".drawer .step").count(), 0);
      assert.equal(
        await p.locator(".wkSlot").filter({ hasText: "Joint setting" }).count(),
        0,
      );
      await p.locator(".drawer h2 button").click();
      await p.locator("header select").selectOption("2");
      await click("Week");
      await row("West End").locator(".wkName").first().click();
      await p.locator(".drawer input[type=date]").first().fill("2026-12-31");
      assert.equal(
        await p.locator(".drawer input[type=date]").last().inputValue(),
        "2027-01-04",
      );
      await p.locator(".drawer h2 button").click();
      await click("List");
      await job.locator(".dateLink").click();
      await p.locator(".compact input[type=date]").first().fill("2026-12-31");
      await p.locator(".compact textarea").fill("Site access");
      await click("Request change");
      assert.equal(await p.locator(".drawer").count(), 0);
      await p.locator("header select").selectOption("0");
      await job.locator(".finishLink").click();
      await click("Approve dates");
      assert.match(await job.innerText(), /04\/01\/2027/);
      await p.locator("header select").selectOption("5");
      await click("Week");
      assert.equal(
        await row("Lakeside")
          .locator(".wkSlot")
          .first()
          .getAttribute("data-days"),
        "2",
      );
      assert.deepEqual(errors, []);
      console.log("PASS week", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
