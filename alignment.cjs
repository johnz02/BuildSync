const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    for (const locale of ["en-AU", "zh-CN"]) {
      const p = await b.newPage({ locale });
      p.setDefaultTimeout(5000);
      await p.goto(
        process.env.BUILDSYNC_TEST_URL ||
          require("url").pathToFileURL(
            require("path").resolve("dist/index.html"),
          ).href,
      );
      for (const width of [1440, 1166, 1024, 768, 390, 320]) {
        await p.setViewportSize({ width, height: 900 });
        for (const i of [4, 1, 0, 2, 3, 5]) {
          if (width < 768) await p.locator(".menuToggle").click();
          await p.locator("aside>button").nth(i).click();
          if (i === 0 && width > 980)
            await p.locator(".switch button").last().click();
          const coords = await p.evaluate(() => {
            const rows = [
              ...document.querySelectorAll(".item.columns,.log,.manage .item"),
            ].filter((r) => r.offsetWidth);
            return rows.map((r) =>
              [...r.children].slice(0, 4).map((el) => {
                const a = el.getBoundingClientRect();
                if (a.right > innerWidth + 1 || a.left < 0)
                  throw Error(el.innerText);
                return Math.round(a.left);
              }),
            );
          });
          if (i === 4) assert.equal(coords.length, 4);
          if (i !== 5)
            for (const r of coords)
              assert.deepEqual(
                r,
                coords[0],
                JSON.stringify({ width, i, r, expected: coords[0] }),
              );
          if (i === 4 && locale === "en-AU" && [1440, 390].includes(width)) {
            console.log(width, coords);
            await p
              .locator(".imports")
              .screenshot({ path: "imports-" + width + ".png" });
          }
        }
      }
      console.log(locale, "6 pages x 6 widths aligned");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
