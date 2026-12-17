<script setup>
import { computed, ref, watch, onUnmounted } from "vue";
import {
  CalendarDays,
  History,
  Bell,
  Users,
  ReceiptText,
  Menu,
  X,
  Plus,
  Layers,
  LockKeyhole,
  ArrowRight,
  Search,
  Mail,
  Phone,
} from "lucide-vue-next";
import { en, toggleLanguage } from "./locale.js";
import Building from "./Building.vue";
const L = (a, b) => (en.value ? a : b);
const key = "buildsync.gyprock.preview.1";
const stamp = (ms = Date.now()) =>
  new Date(ms + 28800000).toISOString().slice(0, 16);
const today = stamp().slice(0, 10);
const day = (s, n) =>
  new Date(Date.parse(s) + 86400000 * n).toISOString().slice(0, 10);
const date = (s) =>
  s
    ? s.slice(0, 10).split("-").reverse().join("/") +
      s.slice(10).replace("T", " ")
    : "—";
const staff = [
  "Alex Morgan",
  "Emma Lee",
  "Sam Taylor",
  "Kai Wong",
  "Ben Ng",
  "Liam Chen",
  "Sophie Park",
].map((name, i) => ({
  name,
  email: name.split(" ")[0].toLowerCase() + "@example.test",
  phone: "+61 491 570 00" + i,
}));
const roles = computed(() => [
  L("Admin", "管理员"),
  L("Site supervisor", "现场主管"),
  L("Site supervisor", "现场主管"),
  ...Array(3).fill(L("Trade crew", "施工班组")),
  L("Finance", "财务"),
]);
const stages = computed(() => [
  L("Metal framing", "金属龙骨"),
  L("Plasterboard fixing", "石膏板固定"),
  L("Joint setting", "接缝批嵌"),
  L("Corner beads", "护角处理"),
  L("Sanding", "打磨"),
]);
const status = computed(() => [
  L("Scheduled", "已排期"),
  L("Delivery booked", "已安排送料"),
  L("In progress", "施工中"),
  L("Awaiting sign-off", "待验收"),
  L("Approved", "已验收"),
  L("On hold", "已暂停"),
]);
const names = [
  "Riverside Apartments",
  "West End Townhouses",
  "Lakeside Homes",
  "Central Business Centre",
  "Pine Grove House",
  "North Shore Gardens",
];
const addresses = [
  "18 River Rd, Applecross",
  "42 West St, Subiaco",
  "9 Lake Dr, Como",
  "88 St Georges Tce, Perth",
  "26 Pine St, Floreat",
  "31 North Rd, Stirling",
];
function job(i, name, site, start, supervisor) {
  return {
    id: "GY-" + (2108 + i),
    name,
    site,
    supervisor,
    start,
    original: start,
    finish: day(start, 4),
    completed: "",
    delivery: "",
    stage: 0,
    hold: false,
    crew: [3, 4, 5, 5, 3],
    times: [],
    log: [],
    changes: 0,
    request: null,
    invoice: null,
    area: null,
  };
}
function sample() {
  const jobs = names.map((n, i) =>
    job(i, n, addresses[i], day(today, [2, 3, -2, 5, -5, -8][i]), 1 + (i % 2)),
  );
  const [a, b, c, , e, f] = jobs;
  a.request = {
    start: day(a.start, 2),
    finish: day(a.finish, 2),
    reason: "Site handover delayed",
    by: 1,
  };
  a.log.push({
    type: "request",
    by: 1,
    time: stamp(),
    text: a.start + " → " + a.request.start + " · " + a.request.reason,
    to: [0],
    read: [],
  });
  b.original = day(b.start, -1);
  b.changes = 1;
  b.log.push({
    type: "approve",
    time: stamp(),
    by: 0,
    text: b.original + " → " + b.start,
    to: [2],
    read: [],
  });
  for (const j of [c, e, f]) {
    book(j, j.start + "T07:30");
    j.stage = j === c ? 2 : 5;
    j.times
      .slice(0, j.stage)
      .forEach((t) => (t.done = t.at.slice(0, 10) + "T16:00"));
    if (j.stage === 5) j.completed = j.times[4].done;
  }
  f.accepted = Date.now() - 86400000;
  f.due = f.accepted + 1800000;
  f.area = 216.5;
  return { jobs, staff, delay: 30, rate: 0 };
}
function book(j, time) {
  j.delivery = time;
  j.times = j.crew.map((id, i) => ({
    at: day(j.start, i) + "T08:00",
    done: "",
  }));
}
const db = ref(JSON.parse(localStorage.getItem(key) || "null") || sample());
const me = ref(0),
  page = ref(0),
  selected = ref(""),
  tab = ref(0),
  q = ref(""),
  menu = ref(false),
  draft = ref({}),
  err = ref(""),
  filter = ref("all"),
  kind = ref("all");
const admin = computed(() => me.value === 0),
  supervisor = computed(() => [1, 2].includes(me.value)),
  worker = computed(() => me.value >= 3 && me.value <= 5),
  finance = computed(() => me.value === 6);
const pages = computed(() => [
  L("Schedule", "施工排期"),
  L("Notifications", "通知"),
  L("Activity log", "操作记录"),
  L("Invoices", "发票"),
  L("Access & contacts", "权限与联系"),
]);
const icons = [CalendarDays, Bell, History, ReceiptText, Users];
const visible = computed(() =>
  admin.value
    ? [0, 1, 2, 3, 4]
    : finance.value
      ? [3, 1]
      : worker.value
        ? [0, 1]
        : [0, 1, 2],
);
const scope = computed(() =>
  db.value.jobs.filter(
    (j) =>
      admin.value ||
      (supervisor.value && me.value === j.supervisor) ||
      (worker.value && j.delivery && j.crew.includes(me.value)) ||
      (finance.value && j.accepted),
  ),
);
const current = computed(() =>
  scope.value.find((j) => j.id === selected.value),
);
const state = (j) =>
  j.accepted
    ? 4
    : j.stage === 5
      ? 3
      : j.hold
        ? 5
        : j.stage
          ? 2
          : j.delivery
            ? 1
            : 0;
const tradeVisible = (j, i) => !worker.value || j.crew[i] === me.value;
const events = computed(() =>
  scope.value
    .flatMap((j) => j.log.map((l) => ({ ...l, j })))
    .filter((l) => admin.value || l.to.includes(me.value) || l.by === me.value)
    .sort((a, b) => b.time.localeCompare(a.time)),
);
const notices = computed(() =>
  events.value.filter((l) => l.to.includes(me.value)),
);
const unread = computed(() =>
  notices.value.filter((l) => !l.read.includes(me.value)),
);
const rows = computed(() =>
  scope.value.filter(
    (j) =>
      (page.value !== 3 || j.accepted) &&
      [j.name, j.id, j.site]
        .join(" ")
        .toLowerCase()
        .includes(q.value.toLowerCase()) &&
      (filter.value === "all" ||
        (filter.value === "changed"
          ? j.changes || j.request
          : filter.value === "pending"
            ? j.request || (j.stage === 5 && !j.accepted)
            : state(j) === filter.value)),
  ),
);
const txt = computed(() =>
  Object.fromEntries(
    Object.entries({
      request: ["Date change requested", "申请改期"],
      approve: ["Dates approved", "日期已批准"],
      counter: ["Alternative dates offered", "已建议替代日期"],
      reject: ["Dates declined", "日期未批准"],
      withdraw: ["Request withdrawn", "已撤回"],
      delivery: ["Delivery booked", "已安排送料"],
      done: ["Stage completed", "工序完成"],
      accept: ["Completion approved", "完工验收通过"],
      rework: ["Rework required", "要求返工"],
      note: ["Site note", "沟通记录"],
      draft: ["Invoice drafted", "已生成草稿"],
      send: ["Sent (demo)", "模拟已发送"],
      assign: ["Allocation updated", "更新指派"],
      create: ["Job created", "新增工单"],
      hold: ["Status updated", "更新状态"],
      area: ["Area returned (mock)", "模拟面积已返回"],
      plan: ["Stage rescheduled", "调整工序时间"],
    }).map(([k, v]) => [k, L(...v)]),
  ),
);
function record(j, type, text = "", to = [], by = me.value) {
  j.log.unshift({
    time: stamp(),
    type,
    text,
    to: [...new Set(to.filter((x) => x !== by))],
    by,
    read: [],
  });
  err.value = "";
}
function go(i) {
  page.value = i;
  menu.value = false;
  selected.value = "";
  q.value = "";
  filter.value = "all";
  err.value = "";
}
function switchRole() {
  go(visible.value[0]);
}
function open(j, t = 0) {
  if (worker.value) t = 1;
  selected.value = j.id;
  tab.value = t;
  kind.value = "all";
  err.value = "";
  draft.value = {
    start: j.start,
    finish: j.finish,
    delivery: j.start + "T07:00",
    reason: "",
    note: "",
    rate: j.invoice?.rate || "",
    area: j.area || "",
    minutes: db.value.delay,
    supervisor: j.supervisor,
    crew: [...j.crew],
    times: j.times.map((s) => s.at),
  };
}
function notify(l) {
  if (!l.read.includes(me.value)) l.read.push(me.value);
  if (finance.value) go(3);
  open(l.j);
}
function fail(a, b) {
  err.value = L(a, b);
}
function change(j, action) {
  const d = draft.value,
    r = j.request;
  if (
    j.delivery ||
    j.accepted ||
    j.hold ||
    (!admin.value && (!supervisor.value || j.supervisor !== me.value))
  )
    return;
  const range = (o) => date(o.start) + " – " + date(o.finish);
  if (action === "withdraw" && r?.by === me.value) {
    j.request = null;
    record(j, action, range(r), [admin.value ? j.supervisor : 0]);
    return open(j);
  }
  if (action === "approve" && r && r.by !== me.value) {
    const old = range(j);
    j.start = r.start;
    j.finish = r.finish;
    j.changes++;
    j.request = null;
    record(j, action, old + " → " + range(j), [r.by]);
    return open(j);
  }
  if (!d.reason.trim()) return fail("Enter a reason.", "请填写原因。");
  if (action === "reject" && admin.value && r?.by === j.supervisor) {
    j.request = null;
    record(j, action, range(r) + " · " + d.reason, [j.supervisor]);
    return open(j);
  }
  if (
    !d.start ||
    !d.finish ||
    d.start > d.finish ||
    range(d) === range(j) ||
    (r && range(d) === range(r))
  )
    return fail(
      "Choose different dates. Finish must not precede start.",
      "请调整日期，完工不能早于开工。",
    );
  if (
    (action === "request" && supervisor.value && !r) ||
    (action === "counter" && admin.value && r?.by === j.supervisor)
  ) {
    j.request = {
      start: d.start,
      finish: d.finish,
      by: me.value,
      reason: d.reason,
    };
    record(j, action, range(r || j) + " → " + range(d) + " · " + d.reason, [
      admin.value ? j.supervisor : 0,
    ]);
    open(j);
  }
}
function delivery(j) {
  const d = draft.value;
  if (!admin.value || j.delivery || j.request || j.hold) return;
  if (!d.delivery || d.delivery.slice(0, 10) > j.start)
    return fail(
      "Delivery must be on or before the start date.",
      "送料不能晚于开工日。",
    );
  book(j, d.delivery);
  if (j.times[0].at < j.delivery) j.times[0].at = j.delivery;
  record(j, "delivery", date(j.delivery), [j.supervisor, j.crew[0]]);
  open(j, 1);
}
function plan(j) {
  const d = draft.value;
  if (!admin.value || j.accepted || j.request || j.stage === 5) return;
  if (
    j.delivery &&
    d.times.some((t, i) => !t || t < j.delivery || (i && t <= d.times[i - 1]))
  )
    return fail(
      "Enter times in stage order after delivery.",
      "工序时间应按顺序排列，且不能早于送料。",
    );
  const diff = [];
  if (!j.delivery && d.supervisor !== j.supervisor) {
    diff.push(who(j.supervisor) + " → " + who(d.supervisor));
    j.supervisor = d.supervisor;
  }
  for (let i = j.stage; i < 5; i++) {
    if (j.crew[i] !== d.crew[i]) {
      diff.push("#" + (i + 1) + " " + who(j.crew[i]) + " → " + who(d.crew[i]));
      j.crew[i] = d.crew[i];
    }
    if (j.delivery && j.times[i].at !== d.times[i]) {
      diff.push(
        "#" + (i + 1) + " " + date(j.times[i].at) + " → " + date(d.times[i]),
      );
      j.times[i].at = d.times[i];
    }
  }
  if (!diff.length) return fail("No changes", "没有更改");
  record(j, "assign", diff.join(" · "), [j.supervisor]);
  if (j.delivery)
    record(
      j,
      "plan",
      "#" + (j.stage + 1) + " " + date(j.times[j.stage].at),
      [j.crew[j.stage]],
      -1,
    );
  open(j, 1);
}
function done(j) {
  if (
    !j.delivery ||
    j.hold ||
    j.stage >= 5 ||
    !(admin.value || j.crew[j.stage] === me.value)
  )
    return;
  if (j.delivery > stamp())
    return fail("Delivery is still in the future.", "尚未到送料时间。");
  const i = j.stage++;
  j.times[i].worker = j.crew[i];
  j.times[i].done = stamp();
  if (j.stage === 5) j.completed = stamp();
  record(j, "done", "#" + (i + 1) + " · " + date(stamp()), [
    0,
    j.stage < 5 ? j.crew[j.stage] : j.supervisor,
  ]);

  open(j, 1);
}
function signoff(j, ok) {
  if (!admin.value || j.stage !== 5 || j.accepted) return;
  if (!ok) {
    if (!draft.value.reason.trim())
      return fail("Explain the rework required.", "请说明返工原因。");
    j.stage = 4;
    j.completed = "";
    j.times[4].done = "";
    record(j, "rework", draft.value.reason, [j.crew[4]]);
    return open(j, 1);
  }
  j.accepted = Date.now();
  j.due = j.accepted + db.value.delay * 60000;
  record(j, "accept", date(stamp(j.accepted)), [6, j.supervisor]);
  open(j);
}
function generate() {
  for (const j of db.value.jobs)
    if (j.accepted && j.due <= Date.now() && j.area > 0 && !j.invoice) {
      j.invoice = { id: "INV-" + j.id, rate: 0, sent: "" };
      record(j, "draft", j.invoice.id + " · " + j.area + " m²", [0, 6], -1);
    }
}
function area(j) {
  if (!j.accepted || j.invoice || !(finance.value || admin.value)) return;
  const n = Number(draft.value.area);
  if (!Number.isFinite(n) || n <= 0)
    return fail("Enter a valid area in m².", "请填写有效面积。");
  j.area = n;
  record(j, "area", n + " m²", [0, 6]);
  generate();
}
function send(j) {
  const r = Number(draft.value.rate);
  if (
    !j.invoice ||
    j.invoice.sent ||
    !(finance.value || admin.value) ||
    !Number.isFinite(r) ||
    r <= 0
  )
    return fail("Enter a valid rate.", "请填写有效单价。");
  j.invoice.rate = r;
  j.invoice.sent = stamp();
  record(j, "send", j.invoice.id + " · " + money(j.area * r), [0, 6]);
}
const money = (n) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(
    n,
  );
const who = (i) => (i === -1 ? "BuildSync" : db.value.staff[i]?.name);
function create() {
  const d = draft.value;
  if (!admin.value || !d.name?.trim() || !d.site?.trim() || !d.start)
    return fail("Complete all fields.", "请填全资料。");
  const j = job(db.value.jobs.length, d.name, d.site, d.start, d.supervisor);
  db.value.jobs.push(j);
  record(j, "create", date(j.start), [j.supervisor]);
  open(j);
}
watch(db, () => localStorage.setItem(key, JSON.stringify(db.value)), {
  deep: true,
  immediate: true,
});
generate();
const timer = setInterval(generate, 5000);
onUnmounted(() => clearInterval(timer));
</script>
<template>
  <div
    class="gy"
    @keydown.esc="
      selected = '';
      menu = false;
    "
  >
    <div v-if="menu" class="shade" @click="menu = false"></div>
    <aside :class="{ show: menu }">
      <div class="brand"><Layers color="#285fe6" /> BuildSync</div>
      <div class="cap">GYPROCK · WA</div>
      <button
        v-for="i in visible"
        :class="{ active: i === page }"
        @click="go(i)"
      >
        <component :is="icons[i]" />{{ pages[i]
        }}<b v-if="i === 1 && unread.length" class="count">{{
          unread.length
        }}</b>
      </button>
      <div class="mt-auto p-3">
        <small>{{ L("Demo workspace", "模拟工作区") }} · AWST</small>{{ who(me)
        }}<small>{{ roles[me] }}</small
        ><a href="?classic" class="text-blue-600">{{
          L("Previous prototype", "旧版原型")
        }}</a>
      </div>
    </aside>
    <main>
      <header>
        <button class="menuToggle" @click="menu = true"><Menu /></button
        ><b>Gyprock</b
        ><button class="lang" @click="toggleLanguage">
          {{ en ? "中文" : "English" }}
        </button>
        <select aria-label="Demo role" v-model="me" @change="switchRole">
          <option v-for="(p, i) in db.staff" :value="i">
            {{ roles[i] }} · {{ p.name }}
          </option>
        </select>
        <button @click="go(1)"><Bell />{{ unread.length || "" }}</button>
      </header>
      <section>
        <div class="tools">
          <h1 class="mr-auto">{{ pages[page] }}</h1>
          <button
            class="primary"
            v-if="admin && page === 0"
            @click="
              draft = { supervisor: 1, start: today };
              selected = 'new';
              err = '';
            "
          >
            <Plus />{{ L("New job", "新建工单") }}
          </button>
        </div>
        <template v-if="page === 0 || page === 3">
          <div class="tools">
            <label class="search"
              ><Search /><input
                type="search"
                v-model="q"
                :placeholder="
                  L('Project, site or work order', '项目、地址或工单')
                "
            /></label>
            <select v-if="!page" v-model="filter">
              <option value="all">{{ L("All jobs", "全部任务") }}</option>
              <option v-if="!worker" value="changed">
                {{ L("Date changes", "日期有变化") }}
              </option>
              <option v-if="admin" value="pending">
                {{ L("Awaiting review", "待审批") }}
              </option>
              <option v-for="(s, i) in status" :value="i">{{ s }}</option>
            </select>
            <small v-if="!page && !worker" class="ml-auto"
              ><i class="mark"></i>{{ L("Dates changed", "已改期") }}　<i
                class="mark amber"
              ></i
              >{{ L("Pending", "待确认") }}</small
            >
          </div>
          <article>
            <div class="jobRow labels">
              <span>{{ L("Job / Site", "工单 / 地址") }}</span><span>{{
                page
                  ? L("Area", "面积")
                  : worker
                    ? L("My stages", "指派工序")
                    : L("Start date", "开工日期")
              }}</span
              ><span>{{
                page
                  ? L("Draft due", "草稿生成时间")
                  : worker
                    ? L("Next visit", "下次进场")
                    : L("Completed date", "实际完工日期")
              }}</span
              ><span>{{ L("Status", "状态") }}</span
              ><span>{{ L("Action", "操作") }}</span>
            </div>
            <div class="jobRow" v-for="j in rows" :key="j.id">
              <button class="jobTitle" @click="open(j)">
                <Building :i="Number(j.id.slice(-2))" /><span
                  >{{ j.name }}<small>{{ j.id }} · {{ j.site }}</small></span
                >
              </button>
              <template v-if="!page && !worker"
                ><div>
                  <small class="mob">{{
                    L("Start date", "开工日期")
                  }}</small><button
                    class="dateLink"
                    @click="open(j, j.request || j.changes ? 2 : 0)"
                  >
                    <i
                      v-if="j.request || j.changes"
                      :class="['mark', { amber: j.request }]"
                    ></i
                    >{{ date(j.start) }}</button
                  ><small
                    >{{ L("Est. finish", "预计完工") }}
                    {{ date(j.finish) }}</small
                  >
                </div>
                <div>
                  <small class="mob">{{
                    L("Completed date", "实际完工")
                  }}</small>{{ date(j.completed.slice(0, 10)) }}
                </div></template
              >
              <template v-else-if="!page"
                ><div>
                  {{
                    j.crew
                      .flatMap((x, i) => (x === me ? [stages[i]] : []))
                      .join(" · ")
                  }}
                </div>
                <div>
                  {{
                    date(
                      j.times.find((t, i) => !t.done && j.crew[i] === me)?.at,
                    )
                  }}
                </div></template
              >
              <template v-else
                ><div>
                  {{ j.area ? j.area + " m²" : L("Awaiting area", "等待面积") }}
                </div>
                <div>{{ date(stamp(j.due)) }}</div></template
              >
              <div>
                <span
                  class="pill"
                  :class="{
                    green: j.accepted,
                    warn: j.hold || (j.stage === 5 && !j.accepted),
                  }"
                  >{{
                    page
                      ? j.invoice?.sent
                        ? L("Sent · demo", "已模拟发送")
                        : j.invoice
                          ? L("Draft", "草稿")
                          : L("Pending", "待生成")
                      : worker
                        ? j.crew[j.stage] === me
                          ? L("Your turn", "轮到你")
                          : L("View stages", "查看工序")
                        : status[state(j)]
                  }}</span><small v-if="j.request">{{
                  j.request.by === 0
                    ? L("With supervisor", "待主管回复")
                    : L("With admin", "待乙方审批")
                }}</small
                ><small v-if="j.delivery && !worker && !page"
                  ><LockKeyhole /> {{ L("Delivery", "送料") }} ·
                  {{ date(j.delivery) }}</small
                >
              </div>
              <button class="btn" @click="open(j, worker ? 1 : 0)">
                {{
                  page
                    ? L("Review", "复核")
                    : worker
                      ? L("Stages", "工序")
                      : j.request || (j.stage === 5 && !j.accepted)
                        ? L("Review", "查看申请")
                        : j.accepted || (j.delivery && !admin)
                          ? L("View", "查看")
                          : L("Edit", "编辑")
                }}
              </button>
            </div>
            <p v-if="!rows.length" class="p-6">
              {{ L("No matching jobs", "暂无匹配工单") }}
            </p>
          </article>
        </template>
        <article v-else-if="page === 4" class="manage">
          <h3>{{ L("Access by assignment", "按指派授权") }}</h3>
          <p>
            {{
              L(
                "Demo roles · Crew A has three members. Assign a supervisor and crew members under each job’s Stages tab.",
                "模拟角色 · A 班组三人。在工单的工序页指派主管及各工序人员。",
              )
            }}
          </p>
          <div class="staff" v-for="(p, i) in db.staff">
            <b
              >{{ p.name }}<small>{{ roles[i] }}</small></b
            ><input v-model="p.email" type="email" /><input
              type="tel"
              v-model="p.phone"
            />
          </div>
          <h3>
            {{ L("Invoice draft delay after sign-off", "验收后开票等待时间") }}
          </h3>
          <select v-model="db.delay">
            <option :value="30">30 min</option>
            <option :value="1440">24 h</option>
          </select>
          <small>{{
            L(
              "Applies to future approvals. All contacts and financial actions are simulated.",
              "仅适用于之后的验收。联系人和财务操作均为模拟。",
            )
          }}</small>
        </article>
        <article v-else>
          <button
            v-if="page === 1"
            class="btn m-4"
            @click="unread.forEach((l) => l.read.push(me))"
          >
            {{ L("Mark all as read", "全部已读") }}
          </button>
          <button
            class="log"
            v-for="l in page === 1 ? notices : events"
            @click="notify(l)"
          >
            <span class="avatar">{{ who(l.by)[0] }}</span>
            <div>
              <b v-if="page === 1 && !l.read.includes(me)">● </b
              >{{ l.j.name }} · {{ txt[l.type]
              }}<small>{{ who(l.by) }} · {{ l.text }}</small>
            </div>
            <small>{{ date(l.time) }}</small>
          </button>
          <p class="p-6" v-if="!(page === 1 ? notices : events).length">
            {{ L("Nothing here yet", "暂无记录") }}
          </p>
        </article>
      </section>
    </main>
    <div v-if="selected" class="shade overlay" @click.self="selected = ''">
      <div class="drawer">
        <h2>
          {{ current?.name || L("New job", "新建工单")
          }}<button class="ml-auto" @click="selected = ''"><X /></button>
        </h2>
        <template v-if="selected === 'new'"
          ><label
            >{{ L("Job name", "项目名") }}<input v-model="draft.name" /></label
          ><label
            >{{ L("Site address", "施工地址")
            }}<input v-model="draft.site" /></label
          ><label
            >{{ L("Start date", "开工日期")
            }}<input type="date" v-model="draft.start" /></label
          ><select v-model="draft.supervisor">
            <option v-for="i in [1, 2]" :value="i">{{ who(i) }}</option></select
          ><button class="primary" @click="create">
            {{ L("Create job", "创建工单") }}
          </button></template
        >
        <template v-for="j in current ? [current] : []" :key="j.id">
          <small>{{ j.id }} · {{ j.site }} · AWST</small>
          <template v-if="page === 3">
            <details class="my-4">
              <summary>
                {{
                  L(
                    "Labour record · pending payroll review",
                    "人工记录 · 待工资复核",
                  )
                }}
              </summary>
              <div v-for="(t, i) in j.times" class="history">
                {{ stages[i] }} · {{ who(t.worker ?? j.crew[i])
                }}<small>{{ date(t.done) }}</small>
              </div>
              <small>{{
                L(
                  "Assignment and completion only. Hours and pay rates are unverified.",
                  "仅记录指派与完成情况，工时及工资标准尚未核实。",
                )
              }}</small>
            </details>
            <div class="box">
              {{ j.invoice?.id || L("Waiting for draft", "等待生成")
              }}<strong
                >{{ L("Approved", "验收") }} ·
                {{ date(stamp(j.accepted)) }}</strong
              >{{ L("Draft due", "预计生成") }} · {{ date(stamp(j.due)) }}
            </div>
            <label
              >{{ L("Andy API · mock area (m²)", "Andy 接口 · 模拟面积 (m²)")
              }}<input
                type="number"
                v-model="draft.area"
                :disabled="!!j.invoice"
            /></label>
            <button v-if="!j.invoice" class="btn" @click="area(j)">
              {{ L("Simulate API response", "模拟接口返回") }}
            </button>
            <template v-if="j.invoice"
              ><label
                >{{ L("Rate (AUD / m², ex GST)", "单价（澳元 / m²，不含 GST）")
                }}<input
                  type="number"
                  v-model="draft.rate"
                  :disabled="!!j.invoice.sent" /></label
              ><strong>{{ money(j.area * draft.rate) }} AUD</strong>
              <button
                class="primary my-4"
                v-if="!j.invoice.sent"
                @click="send(j)"
              >
                {{ L("Send · demo", "模拟发送") }}
              </button>
              <p v-else>
                {{ L("Sent · demo", "已模拟发送") }} {{ date(j.invoice.sent) }}
              </p></template
            >
            <small>{{
              L(
                "Demo only. No tax invoice, email or payment is issued.",
                "仅供演示，不会开具真实税务发票、发送邮件或付款。",
              )
            }}</small>
          </template>
          <template v-else>
            <div v-if="!worker" class="tools mt-4">
              <button
                v-for="(s, i) in [
                  L('Schedule', '排期'),
                  L('Stages', '工序'),
                  L('History', '历史'),
                ]"
                class="btn"
                :class="{ chosen: tab === i }"
                @click="
                  tab = i;
                  err = '';
                "
              >
                {{ s }}
              </button>
            </div>
            <template v-if="tab === 0 && !worker">
              <div class="box">
                {{ status[state(j)] }} · {{ L("Original start", "最初开工") }}
                {{ date(j.original)
                }}<strong>{{ date(j.start) }} – {{ date(j.finish) }}</strong
                >{{ L("Completed", "实际完工") }} · {{ date(j.completed) }}
              </div>
              <div class="box pending" v-if="j.request">
                {{ who(j.request.by) }} · {{ L("Proposed dates", "拟议日期")
                }}<strong
                  >{{ date(j.request.start) }} –
                  {{ date(j.request.finish) }}</strong
                >{{ j.request.reason }}
                <div class="tools mt-3">
                  <button
                    class="primary"
                    v-if="me !== j.request.by"
                    @click="change(j, 'approve')"
                  >
                    {{ L("Approve dates", "同意日期") }}</button><button
                    class="btn"
                    v-else
                    @click="change(j, 'withdraw')"
                  >
                    {{ L("Withdraw", "撤回") }}
                  </button>
                </div>
              </div>
              <template
                v-if="
                  !j.delivery &&
                  !j.hold &&
                  ((!j.request && supervisor) ||
                    (admin && j.request?.by === j.supervisor))
                "
              >
                <div class="pair">
                  <label
                    >{{ L("Start date", "开工日期")
                    }}<input type="date" v-model="draft.start" /></label
                  ><label
                    >{{ L("Estimated finish", "预计完工")
                    }}<input type="date" v-model="draft.finish"
                  /></label>
                </div>
                <textarea
                  v-model="draft.reason"
                  :placeholder="L('Reason required', '请填写原因')"
                ></textarea>
                <div class="tools">
                  <button
                    class="primary"
                    @click="change(j, admin ? 'counter' : 'request')"
                  >
                    {{
                      admin
                        ? L("Offer other dates", "建议其他时间")
                        : L("Request change", "申请改期")
                    }}</button><button
                    v-if="admin"
                    class="btn"
                    @click="change(j, 'reject')"
                  >
                    {{ L("Decline", "拒绝") }}
                  </button>
                </div></template
              >
              <div v-if="admin && !j.delivery && !j.request && !j.hold">
                <label
                  >{{ L("Materials due on site", "材料到场时间")
                  }}<input
                    type="datetime-local"
                    v-model="draft.delivery" /></label
                ><button class="primary" @click="delivery(j)">
                  {{ L("Book delivery & lock dates", "登记送料并锁定日期") }}
                </button>
              </div>
              <p v-if="j.delivery" class="box">
                <LockKeyhole />
                {{
                  L("Read-only for supervisor · Delivery", "主管只读 · 送料")
                }}
                {{ date(j.delivery) }}
              </p>
              <button
                v-if="admin && !j.request && j.stage < 5"
                class="btn my-3"
                @click="
                  j.hold = !j.hold;
                  record(j, 'hold', status[state(j)], [
                    j.supervisor,
                    ...j.crew,
                  ]);
                "
              >
                {{
                  j.hold
                    ? L("Resume job", "恢复任务")
                    : L("Put job on hold", "暂停任务")
                }}
              </button>
              <div v-if="admin && j.stage === 5 && !j.accepted">
                <textarea
                  v-model="draft.reason"
                  :placeholder="L('Reason for rework', '返工原因')"
                ></textarea>
                <div class="tools">
                  <button class="primary" @click="signoff(j, true)">
                    {{ L("Approve completion", "批准完工") }}</button><button
                    class="btn"
                    @click="signoff(j, false)"
                  >
                    {{ L("Request rework", "要求返工") }}
                  </button>
                </div>
              </div>
              <template v-if="!j.delivery">
                <textarea
                  v-model="draft.note"
                  :placeholder="L('Message or phone record', '留言或电话记录')"
                ></textarea
                ><button
                  class="btn"
                  @click="
                    draft.note.trim() &&
                    (record(j, 'note', draft.note, [admin ? j.supervisor : 0]),
                    (draft.note = ''))
                  "
                >
                  {{ L("Add note", "添加留言") }}
                </button></template
              >
            </template>
            <template v-if="tab === 1">
              <label v-if="admin && !j.delivery && !j.request"
                >{{ L("Site supervisor", "现场主管")
                }}<select v-model="draft.supervisor">
                  <option v-for="i in [1, 2]" :value="i">{{ who(i) }}</option>
                </select></label
              >
              <div class="box">
                {{ L("Materials on site", "材料到场") }} ·
                {{ date(j.delivery) }}
              </div>
              <template v-for="(id, i) in j.crew"
                ><div class="step" v-if="tradeVisible(j, i)">
                  <b>{{ i + 1 }} · {{ stages[i] }}</b
                  ><small
                    >{{ date(j.times[i]?.done) || "" }}
                    {{
                      j.times[i]?.done
                        ? L("Done", "已完成")
                        : j.stage === i && j.delivery
                          ? L("Current stage", "当前工序")
                          : L("Planned", "计划")
                    }}</small
                  >
                  <div class="pair" v-if="admin && i >= j.stage && !j.request">
                    <select v-model="draft.crew[i]">
                      <option v-for="x in [3, 4, 5]" :value="x">
                        {{ who(x) }}
                      </option></select
                    ><input
                      v-if="j.delivery"
                      type="datetime-local"
                      v-model="draft.times[i]"
                    />
                  </div>
                  <p v-else>{{ who(id) }} · {{ date(j.times[i]?.at) }}</p>
                  <button
                    class="primary"
                    v-if="
                      j.delivery &&
                      i === j.stage &&
                      !j.hold &&
                      (admin || worker)
                    "
                    @click="done(j)"
                  >
                    {{ L("Done", "完成") }}
                  </button>
                </div></template
              >
              <button
                v-if="admin && j.stage < 5 && !j.request"
                class="btn"
                @click="plan(j)"
              >
                {{ L("Save assignments & times", "保存指派与时间") }}
              </button>
            </template>
            <template v-if="tab === 2 && !worker"
              ><select v-model="kind">
                <option value="all">{{ L("All events", "全部记录") }}</option>
                <option value="dates">{{ L("Dates only", "仅日期") }}</option>
              </select>
              <div
                class="history"
                v-for="l in j.log.filter(
                  (l) =>
                    (admin || l.by === me || l.to.includes(me)) &&
                    (kind === 'all' ||
                      [
                        'request',
                        'approve',
                        'reject',
                        'counter',
                        'withdraw',
                      ].includes(l.type)),
                )"
              >
                {{ txt[l.type] }} · {{ who(l.by)
                }}<small>{{ date(l.time) }}</small
                >{{ l.text }}
              </div></template
            >
            <template v-if="!worker"
              ><div class="contact" v-for="id in [j.supervisor, 0]">
                <b>{{ roles[id] }} · {{ who(id) }}</b
                ><a :href="'mailto:' + db.staff[id].email"
                  ><Mail />{{ db.staff[id].email }}</a
                ><a :href="'tel:' + db.staff[id].phone"
                  ><Phone />{{ db.staff[id].phone }}</a
                >
              </div></template
            >
          </template></template
        >
        <p role="alert">{{ err }}</p>
      </div>
    </div>
  </div>
</template>
<style scoped>
.gy .tools .search input {
  border: 0;
  background: transparent;
  padding: 0;
}

.gy select,
.gy input:not([type="search"]),
.gy textarea {
  padding: 9px;
  border-radius: 8px;
  border: 1px solid #dbe3ee;
  background: white;
  max-width: 100%;
  min-width: 0;
  font-size: 13px;
}
.gy header select {
  max-width: 42%;
}
.jobRow {
  display: grid;
  grid-template-columns:
    minmax(0, 1.65fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)
    104px;
  padding: 20px;
  gap: 16px;
  align-items: center;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
  overflow-wrap: anywhere;
}
.jobRow.labels {
  background: #f8faff;
  color: #526883;
  font-weight: 600;
  padding-block: 14px;
}
.labels span:last-child {
  text-align: center;
}
.jobTitle {
  font-weight: 600;
  text-align: left;
  justify-content: start;
  gap: 12px;
}
.jobTitle span {
  min-width: 0;
}
.jobRow .btn {
  padding: 4px;
  height: auto;
  min-height: 36px;
}
.dateLink {
  font-weight: 600;
  gap: 0;
}
.mark {
  background: #2765e6;
}
.amber {
  background: #ce841b;
}
.pill {
  display: inline-block;
  padding: 4px 9px;
  background: #edf3ff;
  color: #2754a3;
  border-radius: 6px;
  font-size: 12px;
}
.green {
  background: #dcf6ed;
  color: #127060;
}
.warn {
  background: #fff2de;
  color: #975709;
}
.gy small {
  color: #677990;
}
.gy small svg,
.gy .box svg {
  display: inline;
  width: 13px;
  vertical-align: middle;
}
.drawer :is(input, select, textarea) {
  display: block;
  width: 100%;
  margin: 6px 0 14px;
}
.drawer label {
  display: block;
  margin-top: 12px;
  font-size: 13px;
}
.drawer .btn,
.drawer .primary {
  height: auto;
  min-height: 38px;
  padding: 8px 12px;
}
.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.step,
.contact {
  border-top: 1px solid var(--border);
  padding: 14px 0;
}
.contact a {
  display: flex;
  color: #285cbd;
  gap: 10px;
  align-items: center;
  margin-top: 8px;
}
.contact {
  margin-top: 15px;
  font-size: 13px;
}
.staff {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}
[role="alert"] {
  color: #b42c27;
  position: sticky;
  bottom: 0;
  background: white;
}
.mob {
  display: none;
}
@media (max-width: 1100px) {
  .jobRow {
    grid-template-columns: 1fr 1fr;
    gap: 13px;
  }
  .jobRow.labels {
    display: none;
  }
  .jobTitle {
    grid-column: 1/-1;
  }
  .mob {
    display: block;
  }
  .staff {
    grid-template-columns: 1fr;
  }
  .gy header {
    padding: 0 10px;
    gap: 8px;
  }
}
@media (max-width: 560px) {
  .pair {
    grid-template-columns: 100%;
  }
  .gy header select {
    max-width: 35%;
  }
  .jobRow {
    padding: 14px;
  }
  .gy .drawer {
    padding: 16px;
  }
  .gy .drawer .tools button {
    padding: 6px;
    font-size: 12px;
  }
  .gy h1 {
    font-size: 20px;
  }
  .gy .search {
    display: flex;
    width: 100%;
  }
}
</style>
