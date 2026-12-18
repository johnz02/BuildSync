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
      await p.goto(
        process.env.BUILDSYNC_TEST_URL ||
          require("url").pathToFileURL(
            require("path").resolve("dist/index.html"),
          ).href,
      );
      p.setDefaultTimeout(4500);
      const l = (s) => p.locator(s).first(),
        role = (i) => l("header select").selectOption(String(i)),
        inbox = () => l("header [aria-label=Messages]").click(),
        close = () => l(".drawer h2 button").click(),
        open = (t) =>
          p.locator(".threadRow").filter({ hasText: t }).first().click();
      const check = async () => {
        assert.deepEqual(errors, []);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      };
      await p.getByRole("button", { name: "New job" }).click();
      await l(".drawer select").selectOption({ label: "Apex Homes" });
      await p.locator(".drawer input").nth(0).fill("Test House");
      await p.locator(".drawer input").nth(1).fill("23 High St");
      await p.locator(".drawer input").nth(3).fill("TEST-203");
      await p.locator(".drawer input").nth(4).fill("Walls only");
      await l(".drawer textarea").fill("Side gate");
      await p.getByRole("button", { name: "Create job" }).click();
      await role(1);
      await inbox();
      await open("Test House");
      assert.match(await l(".jobFacts").innerText(), /Side gate/);
      await l(".compose textarea").fill("  ");
      assert(await l(".compose button").isDisabled());
      await l(".compose textarea").fill("Access via garage");
      await l(".compose button").click();
      assert.match(await l(".chatEntry").innerText(), /Unread/);
      await close();
      await role(2);
      await inbox();
      assert.equal(await p.getByText("Test House").count(), 0);
      await role(0);
      await inbox();
      await check();
      await l(".mailRoom input").fill("garage");
      assert.equal(await p.locator(".threadRow").count(), 1);
      await open("Test House");
      await l(".compose select").selectOption("phone");
      await l(".compose textarea").fill("Gate confirmed");
      await l(".compose button").click();
      await check();
      await p.screenshot({ path: "message" + width + ".png" });
      await close();
      await role(1);
      await p.reload();
      await inbox();
      await l(".mailRoom .tools button").click();
      assert.equal(await p.locator(".threadRow").count(), 1);
      await open("Test House");
      assert.match(await l(".chatEntry").innerText(), /Phone call/);
      assert.match(await p.locator(".chatEntry").last().innerText(), /· Read/);
      await close();
      await role(0);
      await p
        .locator(".jobRow")
        .filter({ hasText: "Test House" })
        .locator(".directStatus")
        .selectOption("delivery");
      await l(".statusForm .primary").click();
      await role(1);
      await inbox();
      await open("Test House");
      assert.equal(await p.locator(".compose").count(), 0);
      assert.equal(await p.locator(".chatEntry").count(), 2);
      await close();
      await role(3);
      assert.equal(await p.locator("header [aria-label=Messages]").count(), 0);
      await check();
      console.log("PASS messages and project fields", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
