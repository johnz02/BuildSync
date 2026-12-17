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
      p.setDefaultTimeout(4500);
      const job = (name) => p.locator(".jobRow").filter({ hasText: name }),
        select = (name) => job(name).locator(".directStatus"),
        confirm = () => p.locator(".statusForm .primary").click();
      const west = select("West End");
      assert.equal(
        await west.locator("option:checked").innerText(),
        "Scheduled",
      );
      await west.selectOption("delivery");
      await p.locator(".statusForm .btn").click();
      await west.selectOption("delivery");
      await confirm();
      assert.equal(
        await west.locator("option:checked").innerText(),
        "Delivery booked",
      );
      await west.selectOption("start");
      await confirm();
      assert.match(await p.locator("[role=alert]").innerText(), /future/);
      await p.locator(".statusForm .btn").click();
      const lake = select("Lakeside");
      assert.equal(await lake.locator("option[value=approve]").count(), 0);
      await lake.selectOption("start");
      await confirm();
      for (let i = 0; i < 3; i++) {
        await lake.selectOption("next");
        await confirm();
      }
      assert.equal(
        await lake.locator("option:checked").innerText(),
        "Awaiting sign-off",
      );
      await lake.selectOption("rework");
      await confirm();
      assert.match(await p.locator("[role=alert]").innerText(), /rework/);
      await p.locator(".statusForm textarea").fill("Touch up");
      await confirm();
      await lake.selectOption("next");
      await confirm();
      await lake.selectOption("approve");
      await confirm();
      await p.reload();
      assert.match(await job("Lakeside").innerText(), /Approved/);
      assert.equal(await lake.count(), 0);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.locator("header select").selectOption("1");
      assert.equal(await p.locator(".directStatus").count(), 0);
      assert.deepEqual(errors, []);
      console.log("PASS status", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
