const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    for (const width of [1440, 375]) {
      const p = await browser.newPage({
        locale: "en-AU",
        viewport: { width, height: 900 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("dialog", (d) => d.accept());
      p.setDefaultTimeout(3200);
      await p.goto(
        process.env.BUILDSYNC_TEST_URL ||
          require("url").pathToFileURL(
            require("path").resolve("dist/index.html"),
          ).href,
      );
      const nav = async (i) => {
        if (width < 768) await p.locator(".menuToggle").click();
        await p.locator("aside>button").nth(i).click();
      };
      const click = (t) =>
        p
          .getByText(t, { exact: true })
          .filter({ visible: true })
          .first()
          .click();
      const dialog = async (name) => {
        if (name) await p.locator("[role=dialog] input").fill(name);
        await click("Confirm");
      };
      const name = () => p.locator(".manage strong").first().innerText();
      for (const [page, kind, initial] of [
        [5, "client", "Apex Homes"],
        [6, "trade", "Gyprock"],
      ]) {
        await nav(page);
        assert.equal(await name(), initial);
        await click("Add " + kind);
        await dialog("Test " + kind);
        assert.equal(await name(), "Test " + kind);
        await click("Edit");
        await dialog("Updated " + kind);
        await p.locator(".directory input[type=search]").fill("updated");
        assert.equal(await name(), "Updated " + kind);
        await click("Delete");
        await dialog();
        await p.locator(".directory input[type=search]").fill("");
        assert.equal(await name(), initial);
        await click("Edit");
        await dialog("New " + initial);
        assert.equal(await name(), "New " + initial);
        await p.locator(".jobLink").first().click();
        assert(
          (await p.locator(".drawer").innerText()).includes("New " + initial),
        );
        await p.locator("h2 button").click();
        await click("Archive");
        await dialog();
        await nav(0);
        await click("New project");
        assert(
          !(await p.locator(".drawer").innerText()).includes("New " + initial),
        );
        await p.locator("h2 button").click();
        await nav(page);
        await click("Archived");
        await click("Restore");
        await dialog();
        assert.equal(await name(), "New " + initial);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await p.screenshot({ path: kind + width + ".png" });
      }
      await nav(0);
      await p.locator(".project:visible").first().click();
      await click("Add job to project");
      await p.locator(".drawer input").nth(2).fill("Second job");
      await click("Save");
      await p.locator(".item").filter({ hasText: "Second job" }).click();
      await click("Archive project");
      await click("Archived jobs");
      assert.equal(await p.locator(".item.columns").count(), 2);
      await p.locator(".item.columns").first().click();
      await click("Restore project");
      await nav(0);
      await p.locator(".project:visible").first().click();
      await click("Archive job");
      await click("Archived jobs");
      await click("Details");
      await click("Restore job");
      await p.reload();
      await nav(5);
      assert.equal(await name(), "New Apex Homes");
      await p.locator(".role").click();
      await p.locator(".dropdown button").nth(1).click();
      assert.equal(
        await p
          .locator("aside>button")
          .filter({ hasText: /^(Clients|Trades)$/ })
          .count(),
        0,
      );
      assert.deepEqual(errors, []);
      console.log("PASS", width, "CRUD, rename, archive, restore, roles");
    }
  } finally {
    await browser.close();
  }
})();
