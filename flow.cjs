const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" }),
    ctx = await b.newContext({ locale:"zh-CN",viewport: { width: 1440, height: 950 } }), p = await ctx.newPage();
  try {
    p.setDefaultTimeout(2400);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("dist/index.html"))
        .href,
    );
    const find = (s) => p.locator(s).first(),
      click = (s) =>
        p
          .getByText(s, { exact: true })
          .filter({ visible: true })
          .first()
          .click(),
      nav = (i) => p.locator("aside>button").nth(i).click(),
      role = async (i) => {
        await find(".role").click();
        await p.locator(".dropdown button").nth(i).click();
      },
      close = () => find(".drawer h2 button").click(),
      shot = (path) => p.screenshot({ path: path + ".png" }),
      row = (s) => p.locator(".item").filter({ hasText: s }).first();
    await click("月历");
    await find(".month button").waitFor();
    await shot("month");
    await nav(4);
    await shot("queue");
    assert.equal(await p.getByText("核对导入").count(), 3);
    await row("南城公寓").locator("button").click();
    await p.locator(".drawer input").nth(1).fill("32 Ocean Rd");
    await click("保存");
    await row("南城公寓").click();
    await click("沟通记录");
    await find("textarea").fill("周五能进场吗");
    await click("发送留言");
    await close();
    await role(1);
    await nav(3);
    await find(".log").click();
    await find("textarea").fill("同意进场");
    await click("发送留言");
    await click("项目信息");
    await find(".drawer .primary").click();
    const dates = p.locator(".drawer input[type=date]");
    await dates.first().fill("2027-02-01");
    await dates.last().fill("2027-02-05");
    await find("textarea").fill("已确认现场");
    await click("提交改期");
    await role(0);
    await nav(1);
    await row("南城公寓").click();
    await shot("proposal");
    await click("确认改期");
    console.log(
      "PASS month, duplicate, missing address, unscheduled, messages, notification, initial approval",
    );
    await nav(4);
    await row("南城公寓").locator("button").click();
    await click("新增同项目任务");
    await find(".drawer select").selectOption("Painting");
    await p.locator(".drawer input").nth(2).fill("外墙涂装");
    await click("保存");
    await row("外墙涂装").waitFor();
    await nav(2);
    await find(".search input").fill("南城公寓");
    await shot("audit");
    const download = p.waitForEvent("download");
    await click("导出 CSV");
    const data = require("fs").readFileSync(
      await (await download).path(),
      "utf8",
    );
    for (const s of ["确认改期", "同意进场", "外墙涂装", "2027-02-05"])
      assert(data.includes(s), s);
    assert(!data.includes("湖景住宅"));
    console.log("PASS sibling task, category, filtered CSV content");
    await nav(1);
    await row("湖景住宅").click();
    await click("拒绝");
    await row("海湾公寓").click();
    await click("撤回提案");
    assert.equal(await p.locator(".item").count(), 0);
    await nav(5);
    await find("[type=email]").fill("test@example.test");
    await click("生成邀请");
    const code = (await find(".manage .item b").innerText()).split(" ")[1];
    await find(".role").click();
    await click("退出并前往登录");
    await click("注册账号");
    const inputs = p.locator("form input");
    for (const [i, v] of [
      "测试员",
      "invalid",
      "test@example.test",
      "12345678",
    ].entries())
      await inputs.nth(i).fill(v);
    await click("注册并登录");
    await p.getByText("请使用与邀请匹配的邮箱及邀请码").waitFor();
    await inputs.nth(1).fill(code);
    await click("注册并登录");
    await find(".role").waitFor();
    await click("列表");
    assert(
      !(await find("section")
        .innerText()
        .then((t) => t.includes("湖景住宅"))),
    );
    await p.reload();
    await nav(3);
    await click("全部已读");
    assert.equal(await p.locator(".notify").count(), 0);
    await find(".role").click();
    assert.equal(await p.locator(".dropdown button").count(), 1);
    await click("退出并前往登录");
    const sign = async () => {
      await find("[type=email]").fill("test@example.test");
      await find("[type=password]").fill("12345678");
      await click("登录");
    };
    await sign();
    await find(".role").waitFor();
    const office = await p.context().newPage();
    office.setDefaultTimeout(3000);
    await office.goto(p.url());
    await office.locator("aside>button").nth(5).click();
    await office.getByText("停用", { exact: true }).click();
    await p.getByText("账号已停用").waitFor();
    await sign();
    await p.getByText("邮箱或密码不匹配").waitFor();
    await office.getByText("启用", { exact: true }).click();
    await sign();
    await find(".role").waitFor();
    console.log(
      "PASS password login, registered client menu, suspension, session revocation and reactivation",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS reject, withdraw, invite mismatch, signup, scoped projects, mark read",
    );
  } catch (e) {
    await p.screenshot({ path: "failure.png" });
    throw e;
  } finally {
    await b.close();
  }
})();

