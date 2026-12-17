const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    for (const width of [1440, 375]) {
      const ctx = await b.newContext({
        locale: "en-AU",
        viewport: { width, height: 900 },
      });
      const p = await ctx.newPage(),
        errors = [];
      const url =
        process.env.BUILDSYNC_TEST_URL ||
        require("url").pathToFileURL(require("path").resolve("dist/index.html"))
          .href;
      const init = async (a) => {
        a.setDefaultTimeout(4500);
        a.on("pageerror", (e) => errors.push(e.message));
        await a.clock.install({ time: new Date("2026-12-17T04:00:00Z") });
        await a.goto(url, { timeout: 20000 });
      };
      await init(p);
      const l = (s, a = p) => a.locator(s).first(),
        click = (t, a = p) =>
          a.getByRole("button", { name: t, exact: true }).first().click(),
        nav = async (i, a = p) => {
          if (width < 768) await l(".menuToggle", a).click();
          await a.locator("aside>button").nth(i).click();
        },
        role = (i) => l("header select").selectOption(String(i)),
        row = (t, a = p) => a.locator(".jobRow").filter({ hasText: t }).first(),
        open = (t, a = p) => row(t, a).locator(".jobTitle").click(),
        close = (a = p) => l(".drawer h2 button", a).click();
      const check = async (a = p) => {
        assert(
          await a.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        assert.deepEqual(errors, []);
      };
      const shot = async (name) => {
        await check();
        await p.screenshot({ path: name + width + ".png" });
      };
      await nav(5);
      await shot("company");
      await click("Add client");
      await l("[role=dialog] input").fill("Oz Homes");
      await click("Confirm");
      await click("Edit");
      await l("[role=dialog] input").fill("Oz WA");
      await click("Confirm");
      await l(".manage input[type=email]").fill("supervisor@example.test");
      await click("Create invitation");
      const code = await l(".inviteCode").innerText();
      const a = await ctx.newPage();
      await init(a);
      if (width < 768) await l(".menuToggle", a).click();
      await click("Sign out", a);
      await click("Use invitation", a);
      const fill = async (values) => {
        for (const [i, v] of values.entries())
          await a.locator(".auth input").nth(i).fill(v);
      };
      await fill([
        "Owner",
        "0400123456",
        "bad",
        "supervisor@example.test",
        "testOnly123",
      ]);
      await click("Register", a);
      await a.getByText("Check invitation, name and phone.").waitFor();
      await fill([
        "Owner",
        "0400123456",
        code,
        "supervisor@example.test",
        "testOnly123",
      ]);
      await click("Register", a);
      await l(".gy header", a).waitFor();
      await a.reload();
      await l(".gy header", a).waitFor();
      assert.equal(await a.locator(".jobTitle").count(), 0);
      await p.locator(".person").filter({ hasText: "Owner" }).first().waitFor();
      await nav(6);
      await shot("queue");
      assert.equal(await p.getByText("Review import").count(), 3);
      const imp = () =>
        p
          .locator(".imports .columns.item")
          .filter({ hasText: "WO-3202" })
          .locator("button")
          .click();
      await imp();
      await click("Create job");
      await p.getByText("Complete all fields.").waitFor();
      await p
        .locator(".drawer select")
        .first()
        .selectOption({ label: "Oz WA" });
      await p.locator(".drawer input").nth(1).fill("5 High St, Perth");
      await click("Create job");
      await close();
      await nav(6);
      await imp();
      await l(".drawer h2").waitFor();
      assert.equal(await p.getByText("Create job").count(), 0);
      await close();
      await open("South Perth", a);
      await a.locator(".drawer input[type=date]").first().fill("2026-12-17");
      await a.locator(".drawer input[type=date]").last().fill("2026-12-21");
      await l("textarea", a).fill("Site ready");
      await click("Request change", a);
      await close(a);
      await nav(0);
      await open("South Perth");
      await click("Approve dates");
      await click("Book delivery & lock dates");
      await close();
      await open("South Perth", a);
      assert.equal(await a.locator(".drawer textarea").count(), 0);
      await check(a);
      await close(a);
      await role(1);
      assert.equal(await p.getByText("South Perth Apartments").count(), 0);
      await role(6);
      assert.equal(await p.getByText("South Perth Apartments").count(), 0);
      for (const [i, id] of [3, 4, 5, 5, 3].entries()) {
        await role(id);
        await open("South Perth");
        assert.equal(await p.locator(".step").count(), id === 4 ? 1 : 2);
        if (i === 0) await shot("trader");
        await click("Done");
        await close();
      }
      await role(0);
      await open("South Perth");
      await click("Approve completion");
      await close();
      await role(6);
      await p.reload();
      assert.equal(await l("header select").inputValue(), "6");
      await nav(2);
      const slips = p.locator(".slip").filter({ hasText: "South Perth" });
      assert.equal(await slips.count(), 3);
      assert.equal(await slips.locator("button:disabled").count(), 3);
      await nav(0);
      await open("South Perth");
      assert((await l(".drawer").innerText()).includes("Oz WA"));
      await l(".drawer input").fill("150");
      await click("Simulate API response");
      await close();
      await nav(2);
      assert.deepEqual(await slips.locator("strong").allTextContents(), ["$900.00", "$900.00", "$675.00"]);
      await nav(0);
      await p.clock.fastForward(1810000);
      await open("South Perth");
      await p.locator(".drawer input").last().fill("35");
      await shot("finance");
      await click("Send · demo");
      await close();
      assert((await row("South Perth").innerText()).includes("Sent"));
      await role(0);
      await nav(2);
      const dl = p.waitForEvent("download");
      await click("Export CSV");
      const csv = require("fs").readFileSync(await (await dl).path(), "utf8");
      assert(csv.includes("WO-3202"));
      assert(csv.includes("5,250.00"));
      await nav(5);
      await p
        .locator(".directoryList button")
        .filter({ hasText: "Oz WA" })
        .click();
      await click("Disable");
      await a.getByText("Account disabled").waitFor();
      await check();
      console.log(
        "PASS",
        width,
        "client + invitation + role isolation + email deduplication + supervisor lock + five handovers + invoice + CSV + revocation",
      );
      await ctx.close();
    }
  } finally {
    await b.close();
  }
})();
