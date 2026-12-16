const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage({ locale:"zh-CN",viewport: { width: 1440, height: 950 } });
    p.setDefaultTimeout(2800);
    p.on("pageerror", (e) => console.error(e));
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("dist/index.html"))
        .href,
    );
    const l = (s) => p.locator(s).first(),
      click = (s) => p.getByText(s, { exact: true }).first().click(),
      shot = (path) => p.screenshot({ path });
    await shot("desktop.png");
    const initial = await l(".bar").getAttribute("title");
    await l(".edit").click();
    const dates = p.locator("input[type=date]"),
      a = await dates.first().inputValue(),
      end = await dates.last().inputValue();
    await dates.last().fill("2020-01-01");
    await l("textarea").fill("现场验收");
    await click("提交改期");
    await p.getByText("预计完工不能早于开工").waitFor();
    await dates.last().fill(end);
    await dates.first().fill(end);
    await click("提交改期");
    assert((await l(".bar").getAttribute("title")).startsWith(a));
    console.log("PASS invalid range and unchanged baseline");
    await l(".role").click();
    await click("甲方 · Apex Homes · 林悦");
    assert.equal(await p.locator(".line .project").count(), 3);
    await l(".project").click();
    await click("确认改期");
    await p.reload();
    assert((await l(".bar").getAttribute("title")).startsWith(end));
    console.log("PASS client scope, approval, persistence");
    await click("操作记录");
    await p.getByText("现场验收").first().waitFor();
    await click("施工排期");
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("phone.png");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
    await l(".cards .project").click();
    await click("编辑信息");
    await p.locator(".drawer input").last().fill("进场前请电话确认");
    await click("保存");
    await l(".role").click();
    await click("退出并前往登录");
    await click("注册账号");
    await l("form input").fill("小李");
    await l("[type=email]").fill("li@example.test");
    await l("[type=password]").fill("12345678");
    await p.locator("form input").nth(1).fill("invalid");
    await click("注册并登录");
    await p.getByText("请使用与邀请匹配的邮箱及邀请码").waitFor();
    console.log("PASS log, mobile, editing and uninvited signup rejection");
  } finally {
    await b.close();
  }
})();
