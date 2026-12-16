const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" }),
    ctx = await b.newContext({locale:"zh-CN"}),
    owner = await ctx.newPage(),
    client = await ctx.newPage(),
    errors = [];
  try {
    const url = require("url").pathToFileURL(
      require("path").resolve("dist/index.html"),
    ).href;
    for (const p of [owner, client]) {
      p.setDefaultTimeout(3200);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(url);
    }
    const click = (p, t) =>
      p.getByText(t, { exact: true }).filter({ visible: true }).first().click();
    const search = async (p, s) => {
      await p.locator(".search input").fill(s);
    };
    const row = (p) =>
      p.locator(".item").filter({ hasText: "河畔公寓" }).first();
    const close = (p) => p.locator("h2 button").click();
    await client.locator(".role").click();
    await click(client, "甲方 · Apex Homes · 林悦");
    await click(owner, "Summit Living");
    await click(owner, "新增项目");
    assert.equal(
      await owner.locator(".drawer select").first().inputValue(),
      "1",
    );
    await close(owner);
    await owner.locator("aside>button").first().click();
    await search(client, "绿洲住宅");
    assert.equal(await client.locator(".item").count(), 0);
    await search(owner, "绿洲住宅");
    await owner.locator(".item").first().waitFor();
    await search(owner, "北岸花园");
    await click(owner, "查看详情");
    assert.equal(
      await owner.locator(".drawer").getByText("调整排期").count(),
      0,
    );
    await close(owner);
    console.log(
      "PASS company preselection, cross-week search, client visibility, completed lock",
    );
    for (const p of [owner, client]) await search(p, "河畔公寓");
    await row(owner).click();
    await click(owner, "编辑信息");
    await row(client).click();
    await click(client, "编辑信息");
    assert(await client.locator(".drawer select").last().isDisabled());
    await close(client);
    const propose = async (p, n) => {
      await row(p).locator(".btn").click();
      const dates = p.locator(".drawer input[type=date]");
      await dates.first().fill("2027-04-0" + n);
      await dates.last().fill("2027-04-09");
      await p.locator("textarea").fill("第" + n + "轮协调");
      await click(p, "提交改期");
    };
    await propose(client, 1);
    await owner.locator(".drawer").waitFor({ state: "hidden" });
    await row(owner).click();
    await click(owner, "编辑信息");
    await owner.locator(".drawer select").last().selectOption("3");
    await click(owner, "保存");
    await owner.getByText("请先处理改期提案，再完工或取消").waitFor();
    await close(owner);
    await row(owner).click();
    await click(owner, "确认改期");
    await row(client)
      .getByText(/2027-04-01/)
      .first()
      .waitFor();
    await propose(owner, 2);
    await row(client)
      .getByText(/待甲方确认/)
      .waitFor();
    await row(client).click();
    await click(client, "确认改期");
    await row(owner)
      .getByText(/2027-04-02/)
      .first()
      .waitFor();
    await owner.reload();
    await client.reload();
    assert((await owner.locator(".role").innerText()).includes("乙方"));
    assert((await client.locator(".role").innerText()).includes("甲方"));
    await search(client, "河畔公寓");
    await row(client).click();
    await client
      .getByText(/已改期 2 次/)
      .first()
      .waitFor();
    await click(client, "操作历史");
    assert.equal(
      await client.locator(".history").filter({ hasText: "确认改期" }).count(),
      2,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS two independent tabs, stale edit closed, pending lock, bidirectional proposals, two revisions and history after reload",
    );
  } catch (e) {
    console.log(errors);
    console.log((await client.locator("body").innerText()).slice(-450));
    throw e;
  } finally {
    await b.close();
  }
})();
