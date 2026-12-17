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
      p.setDefaultTimeout(4500);
      const url =
        process.env.BUILDSYNC_TEST_URL ||
        require("url").pathToFileURL(require("path").resolve("dist/index.html"))
          .href;
      const role = (i) => p.locator("header select").selectOption(String(i)),
        nav = async () => {
          if (width < 768) await p.locator(".menuToggle").first().click();
          await p
            .locator("aside>button")
            .filter({ hasText: "Payroll" })
            .click();
        };
      const data = () =>
        p.evaluate(() =>
          JSON.parse(localStorage.getItem("buildsync.gyprock.preview.1")),
        );
      await p.goto(url, { timeout: 30000 });
      for (const i of [1, 3]) {
        await role(i);
        assert.equal(await p.getByText("Payroll").count(), 0);
      }
      await role(6);
      await nav();
      const slips = p.locator(".slip"),
        a = slips.first(),
        rate = a.locator("input").first(),
        btn = (t) => a.getByRole("button", { name: t, exact: true });
      assert.equal(await slips.count(), 3);
      const invoice = (await data()).jobs[5].invoice;
      assert.deepEqual(await slips.locator("strong").allTextContents(), [
        "$1,299.00",
        "$1,299.00",
        "$974.25",
      ]);
      for (const x of ["0", "-1", "1.001", "4.01"]) {
        await rate.fill(x);
        await rate.blur();
        assert.equal(await btn("Approve pay").isEnabled(), x === "4.01");
      }
      assert.equal(await a.locator("strong").innerText(), "$1,301.17");
      await btn("Approve pay").click();
      await btn("Cancel").click();
      await btn("Approve pay").click();
      await btn("Confirm approval").click();
      assert.equal(await a.locator("input").count(), 0);
      await btn("Mark as paid").click();
      await btn("Confirm paid · demo").click();
      await p.reload();
      await nav();
      assert.equal(await a.locator("button").count(), 0);
      assert.equal(await p.locator(".paid").count(), 1);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: "pay" + width + ".png" });
      const d = await data();
      assert((await a.innerText()).includes("$4.01"));
      assert.equal(d.jobs[5].pay[3].total, 130117);
      assert.equal(d.audit.filter((x) => x.type === "wagePaid").length, 1);
      assert.deepEqual(d.jobs[5].invoice, invoice);
      assert.deepEqual(errors, []);
      console.log("PASS payroll", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
