const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    for (const delay of [30, 1440]) {
      const p = await b.newPage({
        locale: "en-AU",
        viewport: { width: 1440, height: 900 },
      });
      p.setDefaultTimeout(2800);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.clock.install({ time: new Date("2026-12-17T04:00:00Z") });
      await p.goto(
        require("url").pathToFileURL(require("path").resolve("dist/index.html"))
          .href,
      );
      const l = (s) => p.locator(s).first(),
        click = (t) =>
          p.getByRole("button", { name: t, exact: true }).first().click(),
        role = (i) => l("header select").selectOption(String(i)),
        nav = (i) => p.locator("aside>button").nth(i).click(),
        row = (t) => p.locator(".jobRow").filter({ hasText: t }).first(),
        open = (t) => row(t).locator(".jobTitle").click(),
        close = () => l(".drawer h2 button").click();
      await l(".jobTitle").waitFor();
      await p.screenshot({ path: "gy.png" });
      await nav(4);
      await l(".manage select").selectOption(String(delay));
      await nav(0);
      await open("Riverside");
      await click("Approve dates");
      await click("Book delivery & lock dates");
      await close();
      await role(1);
      assert.equal(await p.locator(".jobTitle").count(), 3);
      await open("Riverside");
      assert.equal(await p.locator(".drawer textarea").count(), 0);
      await close();
      await open("Lakeside");
      await close();
      await role(2);
      await open("West End");
      await l(".drawer input[type=date]").fill("2026-12-21");
      await l("textarea").fill("Access");
      await click("Request change");
      await close();
      await role(0);
      await open("West End");
      await l(".drawer input[type=date]").fill("2026-12-22");
      await l("textarea").fill("New date");
      await click("Offer other dates");
      await close();
      await role(2);
      await open("West End");
      await click("Approve dates");
      await close();
      assert((await row("West End").innerText()).includes("22/12/2026"));
      await role(3);
      await open("Lakeside");
      assert.equal(await p.locator(".step").count(), 2);
      assert.equal(await p.getByText("Done", { exact: true }).count(), 0);
      await close();
      for (const id of [5, 5, 3]) {
        await role(id);
        await open("Lakeside");
        await click("Done");
        await close();
      }
      await role(0);
      await open("Lakeside");
      await click("Approve completion");
      await close();
      await open("Pine Grove");
      await click("Request rework");
      assert((await l("[role=alert]").innerText()).length > 0);
      await l("textarea").fill("Sand again");
      await click("Request rework");
      await close();
      await role(3);
      await open("Pine Grove");
      await click("Done");
      await close();
      await role(0);
      await open("Pine Grove");
      await click("Approve completion");
      await close();
      await role(6);
      await open("Lakeside");
      await l(".drawer input").fill("122.5");
      await click("Simulate API response");
      await close();
      await p.clock.fastForward((delay - 1) * 60000);
      assert(!(await row("Lakeside").innerText()).includes("Draft"));
      await p.clock.fastForward(70000);
      assert((await row("Lakeside").innerText()).includes("Draft"));
      assert(!(await row("Pine Grove").innerText()).includes("Draft"));
      await open("Pine Grove");
      await l(".drawer input").fill("0");
      await click("Simulate API response");
      assert((await l("[role=alert]").innerText()).length > 0);
      await close();
      await open("Lakeside");
      assert.equal(await p.getByText("Simulate API response").count(), 0);
      await p.locator(".drawer input").last().fill("10");
      await click("Send · demo");
      await close();
      await p.reload();
      await role(6);
      assert((await row("Lakeside").innerText()).includes("Sent"));
      await role(0);
      await p.setViewportSize({ width: 375, height: 820 });
      await l(".lang").click();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        delay,
        "minutes, role scope, lock, counteroffer, stages, finance, reload and mobile",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
