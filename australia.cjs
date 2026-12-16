const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "msedge" }),
    ctx = await b.newContext({
      locale: "en-AU",
      viewport: { width: 1440, height: 950 },
    }),
    p = await ctx.newPage();
  try {
    p.setDefaultTimeout(2400);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.env.BUILDSYNC_TEST_URL ||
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

    const scan = async () => {
      const issues = await p.evaluate(() => {
        const errors = [];
        if (document.documentElement.scrollWidth > innerWidth)
          errors.push("page width");
        for (const el of document.querySelectorAll(
          "button, input, [title], .drawer,.slotDates,.project span,.legend,.bar,.item,.log,.tools,.month,.date,.manage,header",
        )) {
          if (!el.getClientRects().length || el.matches(".lang")) continue;
          const text = [
            el.innerText,
            el.title,
            el.placeholder,
            el.getAttribute("aria-label"),
          ]
            .join(" ")
            .replaceAll("中文", "");
          if (/[一-鿿]/.test(text)) errors.push(text.slice(0, 120));
          if (
            el.scrollWidth > el.clientWidth + 3 ||
            el.scrollHeight > el.clientHeight + 3
          )
            errors.push([
              el.className,
              text.slice(0, 50),
              el.scrollWidth,
              el.clientWidth,
              el.scrollHeight,
              el.clientHeight,
            ]);
        }
        return errors;
      });
      assert.deepEqual(
        issues,
        [],
        String(p.viewportSize().width) + JSON.stringify(issues.slice(0, 3)),
      );
    };
    for (const width of [320, 375, 768, 1024, 1280, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      for (let i = 0; i < 6; i++) {
        if (width < 768) await find(".menuToggle").click();
        await nav(i);
        await scan();
      }
      if (width < 768) await find(".menuToggle").click();
      await nav(0);
      if (width > 980) {
        await click("Timeline");
        await scan();
        await click("Month");
        await scan();
        await click("Timeline");
      }
      await find(".project:visible").click();
      await click("History");
      await scan();
      await close();
    }
    await click("Timeline");
    await scan();
    await click("Month");
    await scan();
    await find(".month button").waitFor();
    await shot("month");
    await nav(4);
    await shot("queue");
    assert.equal(await p.getByText("Review import").count(), 3);
    await row("South Perth Apartments").locator("button").click();
    await p.locator(".drawer input").nth(1).fill("32 Ocean Rd");
    await click("Save");
    await row("South Perth Apartments").click();
    await click("Messages");
    await find("textarea").fill("Can we start on Friday?");
    await click("Send message");
    await close();
    await role(1);
    await nav(3);
    await find(".log").click();
    await find("textarea").fill("Site access confirmed");
    await click("Send message");
    await click("Details");
    await find(".drawer .primary").click();
    const dates = p.locator(".drawer input[type=date]");
    await dates.first().fill("2027-02-01");
    await dates.last().fill("2027-02-05");
    await find("textarea").fill("Site ready");
    await click("Submit request");
    await role(0);
    await nav(1);
    await row("South Perth Apartments").click();
    await shot("proposal");
    await scan();
    await click("Approve change");
    console.log(
      "PASS month, duplicate, missing address, unscheduled, messages, notification, initial approval",
    );
    await nav(4);
    await row("South Perth Apartments").locator("button").click();
    await click("Add job to project");
    await find(".drawer select").selectOption("Painting");
    await p.locator(".drawer input").nth(2).fill("Exterior painting");
    await click("Save");
    await row("Exterior painting").waitFor();
    await nav(2);
    await find(".search input").fill("South Perth Apartments");
    await shot("audit");
    const download = p.waitForEvent("download");
    await click("Export CSV");
    const data = require("fs").readFileSync(
      await (await download).path(),
      "utf8",
    );
    for (const s of [
      "Dates approved",
      "Site access confirmed",
      "Exterior painting",
      "2027-02-05",
    ])
      assert(data.includes(s), s);
    assert(
      !/\p{Script=Han}/u.test(data),
      data.match(/.{0,10}\p{Script=Han}.{0,10}/u)?.[0],
    );
    assert(!data.includes("Lakeside Homes"));
    console.log("PASS sibling task, category, filtered CSV content");
    await nav(1);
    await row("Lakeside Homes").click();
    await click("Decline");
    await row("Bayview Apartments").click();
    await click("Withdraw request");
    assert.equal(await p.locator(".item").count(), 0);
    await nav(5);
    await find("[type=email]").fill("test@example.test");
    await click("Create invitation");
    const code = (await find(".manage .item b").innerText()).split(" ").at(-1);
    await find(".role").click();
    await click("Sign out");
    await click("Create account");
    const inputs = p.locator("form input");
    for (const [i, v] of [
      "Tester",
      "invalid",
      "test@example.test",
      "12345678",
    ].entries())
      await inputs.nth(i).fill(v);
    await click("Register and sign in");
    await p
      .getByText("Enter the invited email and matching invitation code")
      .waitFor();
    await inputs.nth(1).fill(code);
    await click("Register and sign in");
    await find(".role").waitFor();
    await click("List");
    assert(
      !(await find("section")
        .innerText()
        .then((t) => t.includes("Lakeside Homes"))),
    );
    await p.reload();
    await nav(3);
    await click("Mark all as read");
    assert.equal(await p.locator(".notify").count(), 0);
    await find(".role").click();
    assert.equal(await p.locator(".dropdown button").count(), 1);
    await click("Sign out");
    const sign = async () => {
      await find("[type=email]").fill("test@example.test");
      await find("[type=password]").fill("12345678");
      await click("Sign in");
    };
    await sign();
    await find(".role").waitFor();
    const office = await p.context().newPage();
    office.setDefaultTimeout(3000);
    await office.goto(p.url());
    await office.locator("aside>button").nth(5).click();
    await office.getByText("Disable", { exact: true }).click();
    await p.getByText("Account disabled").waitFor();
    await sign();
    await p.getByText("Incorrect email or password").waitFor();
    await office.getByText("Enable", { exact: true }).click();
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
