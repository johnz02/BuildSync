const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage({
      locale: "en-AU",
      viewport: { width: 1440, height: 900 },
    });
    p.setDefaultTimeout(2800);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("dist/index.html"))
        .href,
    );
    const ck = async () => {
      const t = await p.locator("body").innerText();
      assert.deepEqual(
        [
          ...new Set(
            t
              .split("\n")
              .filter((s) => /[\u4e00-\u9fff]/.test(s) && s !== "中文"),
          ),
        ].slice(0, 10),
        [],
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    const cl = (s) => p.locator(s).first().click();
    console.log((await p.locator("body").innerText()).slice(0, 650));
    await p.locator(".search input").fill("Riverside");
    assert.equal(await p.locator(".item").count(), 1);
    await p.locator(".search input").fill("");
    await cl(".switch button");
    await cl(".project");
    await ck();
    await cl("h2 button");
    for (let i = 0; i < 6; i++) {
      await p.locator("aside>button").nth(i).click();
      await ck();
      if(i===2){
        const download=p.waitForEvent("download")
        await p.getByText("Export CSV").click()
        const csv=require("fs").readFileSync(await (await download).path(),"utf8")
        assert(csv.split("\n")[0].includes('"Notes"'))
        assert(/\d{2}\/\d{2}\/\d{4}/.test(csv))
        console.log("PASS English CSV")
      }
    }
    await cl("aside>button");
    await cl(".edit");
    await ck();
    await cl("h2 button");
    await cl(".lang");
    await p.reload();
    assert.equal(await p.locator("html").getAttribute("lang"), "zh-CN");
    await cl(".lang");
    await p.setViewportSize({ width: 375, height: 810 });
    await ck();
    await cl(".role");
    await p.locator(".dropdown button").last().click();
    await ck();
    await cl(".lang");
    console.log(await p.locator("h1").innerText());
  } finally {
    await b.close();
  }
})();
