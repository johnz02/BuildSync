<script setup>
import { computed, ref, watch, onUnmounted } from "vue";
import {
  MessageSquare,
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
import WeekBoard from "./WeekBoard.vue";
import MonthBoard from "./MonthBoard.vue";
import Payroll from "./Payroll.vue";
import Directory from "./Directory.vue";
import { Wallet, Inbox, Building2 } from "lucide-vue-next";
import { en, tr, toggleLanguage } from "./locale.js";
import Building from "./Building.vue";
const L = (a, b) => (en.value ? a : b);
const key = "buildsync.gyprock.preview.1";
const stamp = (ms = Date.now()) =>
  new Date(ms + 28800000).toISOString().slice(0, 16);
const viewMode = ref("list");
function stats(j) {
  const ids = j.crew.map((_, i) => i).filter((i) => tradeVisible(j, i));
  const n = ids.filter((i) => j.times[i]?.done).length;
  return {
    n,
    total: ids.length,
    pct: Math.round((100 * n) / (ids.length || 1)),
  };
}
function progress(j) {
  const { n, total, pct } = stats(j);
  return n + "/" + total + " · " + pct + "%";
}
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
  ...Array(3).fill(L("Trader", "施工人员")),
  L("Finance", "财务"),
  ...db.value.staff.slice(7).map(() => L("Site supervisor", "现场主管")),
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
  L("Unscheduled", "待排期"),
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
const clientId = ref(0),
  clientFilter = ref(-1),
  inviteEmail = ref(""),
  member = ref(null),
  feedback = ref(""),
  auth = ref(null),
  archive = ref(false);
const accountLog = { name: "BuildSync", id: "", log: [] };
const model = db.value;
model.companies ??= ["Apex Homes", "Summit Living"];
model.invites ??= [];
model.audit ??= [];
model.staff[1].client = 0;
model.staff[2].client = 1;
for (const j of model.jobs) j.c ??= model.staff[j.supervisor].client;
model.mail ??= [
  {
    code: "WO-3201",
    name: "Coastal House",
    site: "22 Ocean Way, Perth",
    start: day(today, 2),
    c: 0,
  },
  {
    code: "WO-3202",
    name: "South Perth Apartments",
    site: "",
    start: "",
    c: 0,
  },
  {
    code: "WO-3203",
    name: "Eastside Homes",
    site: "8 Hill Rd, Perth",
    start: day(today, 3),
    c: -1,
  },
  {
    code: "GY-2108",
    name: "Riverside Apartments",
    site: addresses[0],
    start: today,
    c: 0,
  },
];
const activeClients = computed(() =>
  db.value.companies
    .map((name, i) => ({ name, i }))
    .filter((x) => x.name && !db.value.retired?.client[x.i]),
);
const forClient = (c) =>
  db.value.staff.flatMap((p, i) => (p.client === c && !p.disabled ? [i] : []));
const linked = (c) =>
  db.value.staff.map((p, i) => ({ ...p, i })).filter((p) => p.client === c);
const clientName = (j) =>
  db.value.companies[j.c] || L("Unmatched client", "客户未匹配");
const existing = (m) =>
  db.value.jobs.find((j) => j.order === m.code || j.id === m.code);
const emailUsed = (email, except = -1) =>
  db.value.staff.some(
    (p, i) => i !== except && p.email.toLowerCase() === email,
  ) || db.value.invites.some((p) => p.email === email);
const validEmail = (s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);
function flash(s) {
  feedback.value = s;
  setTimeout(() => {
    if (feedback.value === s) feedback.value = "";
  }, 3000);
}
function audit(type, text) {
  db.value.audit.unshift({
    ...actorInfo(me.value),
    time: stamp(),
    by: me.value,
    actor: who(me.value),
    email: db.value.staff[me.value].email,
    type,
    text,
    to: [],
    read: [],
  });
}
function directoryLog(j, type, text) {
  if (j) record(j, "rename", text, [j.supervisor]);
  else audit("client", tr(type) + " · " + text);
}
function invite() {
  const email = inviteEmail.value.trim().toLowerCase();
  if (!admin.value || !activeClients.value.some((c) => c.i === clientId.value))
    return;
  if (!validEmail(email) || emailUsed(email))
    return flash(
      L(
        "Check the email. It may already be in use.",
        "请检查邮箱，可能已被占用。",
      ),
    );
  db.value.invites.push({
    email,
    client: clientId.value,
    code: crypto.randomUUID().slice(0, 8),
  });
  audit("invite", db.value.companies[clientId.value] + " · " + email);
  inviteEmail.value = "";
}
function revoke(p) {
  if (!admin.value) return;
  db.value.invites.splice(db.value.invites.indexOf(p), 1);
  audit("revoke", p.email);
}
function disable(i) {
  const p = db.value.staff[i];
  if (!admin.value || p.client == null) return;
  if (
    !p.disabled &&
    db.value.jobs.some((j) => j.supervisor === i && !j.accepted && !j.archived)
  )
    return flash(
      L(
        "Reassign or finish open jobs first.",
        "请先重新指派或完成未结束工单。",
      ),
    );
  p.disabled = !p.disabled;
  audit(p.disabled ? "disable" : "enable", p.email);
}
function saveMember() {
  const p = member.value,
    email = p.email.trim().toLowerCase();
  if (
    !admin.value ||
    !p.name.trim() ||
    !p.phone.trim() ||
    !validEmail(email) ||
    emailUsed(email, p.i)
  )
    return flash(
      L(
        "Check name, unique email and phone.",
        "请检查姓名、邮箱唯一性和电话。",
      ),
    );
  const old = db.value.staff[p.i];
  audit(
    "contact",
    [old.name, old.email, old.phone].join(" · ") +
      " → " +
      [p.name, email, p.phone].join(" · "),
  );
  Object.assign(old, { name: p.name.trim(), email, phone: p.phone.trim() });
  member.value = null;
}
async function login() {
  const a = auth.value,
    email = a.email.trim().toLowerCase(),
    iv = db.value.invites.find(
      (p) =>
        p.email === email &&
        p.code === a.code?.trim() &&
        !db.value.retired?.client[p.client],
    );
  if (!validEmail(email) || a.password.length < 8)
    return fail(
      "Use a valid email and 8+ characters.",
      "请输入正确邮箱和至少八位密码。",
    );
  let id = db.value.staff.findIndex(
    (p) => p.email === email && p.hash && !p.disabled,
  );
  if (a.signup && (!iv || !a.name?.trim() || !a.phone?.trim()))
    return fail(
      "Check invitation, name and phone.",
      "请核对邀请、姓名和电话。",
    );
  const salt = a.signup ? crypto.randomUUID() : db.value.staff[id]?.salt;
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(a.password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: new TextEncoder().encode(salt),
          iterations: 150000,
          hash: "SHA-256",
        },
        passwordKey,
        256,
      ),
    ),
  ).join(".");
  if (auth.value !== a) return;
  if (a.signup) {
    if (
      !db.value.invites.includes(iv) ||
      db.value.staff.some((p) => p.email === email)
    )
      return fail("Invitation no longer valid", "邀请已失效");
    db.value.invites.splice(db.value.invites.indexOf(iv), 1);
    id =
      db.value.staff.push({
        name: a.name.trim(),
        email,
        phone: a.phone.trim(),
        client: iv.client,
        hash,
        salt,
      }) - 1;
  } else if (id < 0 || hash !== db.value.staff[id].hash)
    return fail("Check your sign-in details.", "登录信息无效。");
  me.value = id;
  auth.value = null;
  switchRole();
  sessionStorage.setItem(key + ".login", String(id));
  sessionStorage.setItem(key + ".signed", stamp());
  audit(a.signup ? "register" : "login", email);
}
function signOut() {
  sessionStorage.setItem(key + ".login", "out");
  audit("logout", who(me.value));
  go(0);
  auth.value = { email: "", password: "", signup: false };
}
function intake(m) {
  transition.value = "";
  quick.value = false;
  if (!admin.value) return;
  const found = m && existing(m);
  if (found) return open(found);
  const c = m?.c ?? clientFilter.value;
  draft.value = {
    task: m?.task || "",
    siteNotes: m?.siteNotes || "",
    imported: !!m,
    name: m?.name || "",
    site: m?.site || "",
    c,
    start: m ? m.start : today,
    order: m?.code || "",
    supervisor: forClient(c)[0] ?? -1,
  };
  selected.value = "new";
  err.value = "";
}
function archiveJob(j) {
  if (
    !admin.value ||
    j.delivery ||
    j.request ||
    !confirm(
      L(
        "Change archive status? History will be kept.",
        "确认更改归档状态？历史记录会保留。",
      ),
    )
  )
    return;
  if (j.archived && !forClient(j.c).includes(j.supervisor))
    return fail("Restore the supervisor first.", "请先恢复主管。");
  j.archived = !j.archived;
  record(j, j.archived ? "archive" : "restore", j.id, [j.supervisor]);
  selected.value = "";
}
const logRows = computed(() =>
  events.value.filter((l) =>
    [
      l.j.name,
      l.j.order,
      l.company,
      l.email,
      l.reason,
      l.j.id,
      l.actor || who(l.by),
      txt.value[l.type],
      l.text,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.value.toLowerCase()),
  ),
);
function exportLog(ls) {
  const rows = [
    [
      L("Time AWST", "时间 AWST"),
      L("Job", "工单"),
      L("User", "人员"),
      L("Email", "邮箱"),
      L("Event", "操作"),
      L("Details", "详情"),
      L("Work order", "外部工单号"),
      L("Channel", "沟通渠道"),
      L("Recipient", "接收人"),
      L("Company", "公司"),
      L("Role", "角色"),
      L("Signed in", "登录时间"),
      L("Before", "变更前"),
      L("After", "变更后"),
      L("Reason", "原因"),
    ],
    ...ls.map((l) => [
      date(l.time),
      l.j.id,
      l.actor || who(l.by),
      l.email,
      txt.value[l.type],
      l.text,
      l.j.order,
      channels.value[l.channel],
      l.recipient,
      l.company,
      roleName(l),
      date(l.loginAt),
      l.before,
      l.after,
      l.reason,
    ]),
  ];
  const csv = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^\s*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
  a.download = "Gyprock-" + today + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
watch(clientId, () => (inviteEmail.value = ""));

const admin = computed(() => me.value === 0),
  supervisor = computed(() => db.value.staff[me.value]?.client != null),
  worker = computed(() => me.value >= 3 && me.value <= 5),
  finance = computed(() => me.value === 6);
const pages = computed(() => [
  L("Schedule", "施工排期"),
  L("Notifications", "通知"),
  L("Activity log", "操作记录"),
  L("Invoices", "发票"),
  L("Access & contacts", "权限与联系"),
  L("Clients", "客户管理"),
  L("Import work orders", "邮件导入"),
  L("Payroll", "工资结算"),
  L("Messages", "消息中心"),
]);
const icons = [
  CalendarDays,
  Bell,
  History,
  ReceiptText,
  Users,
  Building2,
  Inbox,
  Wallet,
  MessageSquare,
];
const visible = computed(() =>
  admin.value
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8]
    : finance.value
      ? [3, 1, 7]
      : worker.value
        ? [0, 1]
        : [0, 1, 2, 8],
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
  !j.start
    ? 6
    : j.accepted
      ? 4
      : j.stage === 5
        ? 3
        : j.hold
          ? 5
          : j.stage || j.times[0]?.started
            ? 2
            : j.delivery
              ? 1
              : 0;
const tradeVisible = (j, i) => !worker.value || j.crew[i] === me.value;
const events = computed(() =>
  scope.value
    .flatMap((j) => j.log.map((l) => ({ ...l, j })))
    .concat(
      admin.value ? db.value.audit.map((l) => ({ ...l, j: accountLog })) : [],
    )
    .filter((l) => admin.value || l.to.includes(me.value) || l.by === me.value)
    .sort((a, b) => b.time.localeCompare(a.time)),
);
const onlyUnread = ref(false);
const channels = computed(() => ({
  message: L("Message", "留言"),
  phone: L("Phone call", "电话记录"),
  email: L("Email record", "邮件记录"),
}));
const messaging = computed(() => admin.value || supervisor.value);
const messages = (j) =>
  j.log.filter(
    (l) =>
      l.type === "note" &&
      (admin.value || l.to.includes(me.value) || l.by === me.value),
  );
const unseen = (j) =>
  messages(j).filter(
    (l) => l.to.includes(me.value) && !l.read.includes(me.value),
  );
function readThread(j) {
  if (!messaging.value || !scope.value.includes(j)) return;
  unseen(j).forEach((l) => l.read.push(me.value));
}
const inbox = computed(() =>
  scope.value
    .filter(
      (j) =>
        (!onlyUnread.value || unseen(j).length) &&
        [
          j.name,
          j.id,
          j.site,
          j.order,
          clientName(j),
          who(j.supervisor),
          ...messages(j).flatMap((l) => [l.text, l.actor]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.value.trim().toLowerCase()),
    )
    .sort((a, b) =>
      (messages(b)[0]?.time || "").localeCompare(messages(a)[0]?.time || ""),
    ),
);
const upcoming = computed(() =>
  scope.value.filter(
    (j) =>
      !j.archived &&
      !j.hold &&
      j.start >= today &&
      j.start < day(today, 3) &&
      !j.completed,
  ),
);
function sendNote(j) {
  const body = draft.value.note.trim();
  if (
    !messaging.value ||
    !scope.value.includes(j) ||
    j.archived ||
    j.delivery ||
    !body ||
    body.length > 2000 ||
    !channels.value[draft.value.channel]
  )
    return;
  record(j, "note", body, [admin.value ? j.supervisor : 0]);
  Object.assign(j.log[0], {
    channel: draft.value.channel,
    recipient: who(admin.value ? j.supervisor : 0),
  });
  draft.value.note = "";
}
function actorInfo(id) {
  const person = db.value.staff[id];
  return {
    company:
      person?.client != null
        ? db.value.companies[person.client]
        : id === -1
          ? "BuildSync"
          : "",
    roleId: id,
    loginAt:
      id === me.value ? sessionStorage.getItem(key + ".signed") || "" : "",
  };
}
function roleName(l) {
  return l.roleId === -1 ? "BuildSync" : roles.value[l.roleId] || "—";
}
function threadTab(j, i) {
  tab.value = i;
  err.value = "";
  if (i === 3) readThread(j);
}

const messageCount = computed(() =>
  messaging.value ? scope.value.reduce((n, j) => n + unseen(j).length, 0) : 0,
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
      (page.value === 3 || !!j.archived === archive.value) &&
      (clientFilter.value === -1 || clientFilter.value === j.c) &&
      [j.name, j.id, j.site, j.order, j.task, j.siteNotes, clientName(j)]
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
      wageRate: ["Labour rate changed", "修改工资单价"],
      wageApprove: ["Pay approved", "工资审核"],
      wagePaid: ["Marked paid (demo)", "模拟已付款"],
      client: ["Client updated", "客户资料"],
      invite: ["Supervisor invited", "邀请主管"],
      revoke: ["Invitation revoked", "撤销邀请"],
      contact: ["Contact updated", "更新联系人"],
      login: ["Signed in", "登录"],
      register: ["Registered", "注册"],
      logout: ["Signed out", "退出"],
      disable: ["Account disabled", "停用账号"],
      enable: ["Account enabled", "启用账号"],
      rename: ["Client renamed", "客户更名"],
      import: ["Email imported", "邮件导入"],
      archive: ["Job archived", "工单归档"],
      restore: ["Job restored", "恢复工单"],
      request: ["Date change requested", "申请改期"],
      approve: ["Dates approved", "日期已批准"],
      counter: ["Alternative dates offered", "已建议替代日期"],
      reject: ["Dates declined", "日期未批准"],
      withdraw: ["Request withdrawn", "已撤回"],
      delivery: ["Delivery booked", "已安排送料"],
      started: ["Stage started", "工序开工"],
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
    ...actorInfo(by),
    time: stamp(),
    actor: who(by),
    email: db.value.staff[by]?.email,
    type,
    text,
    to: [...new Set(to.filter((x) => x !== by))],
    by,
    read: [],
  });
  err.value = "";
}
function go(i) {
  onlyUnread.value = false;
  archive.value = false;
  clientFilter.value = -1;
  member.value = null;
  feedback.value = "";
  page.value = i;
  menu.value = false;
  selected.value = "";
  q.value = "";
  filter.value = "all";
  err.value = "";
}
function switchRole() {
  sessionStorage.removeItem(key + ".signed");
  viewMode.value = "list";
  sessionStorage.setItem(key + ".login", String(me.value));
  go(visible.value[0]);
}
const transition = ref("");
function choices(j) {
  if (!admin.value || j.archived || j.accepted) return [];
  if (j.request) return [["dates", L("Review dates", "处理改期")]];
  if (!j.start) return [];
  if (j.hold) return [["active", L("Resume job", "恢复任务")]];
  if (j.stage === 5)
    return [
      ["approve", status.value[4]],
      ["rework", L("Rework required", "需返工")],
    ];
  const out = [];
  if (!j.delivery) out.push(["delivery", status.value[1]]);
  else {
    const i = j.stage;
    if (!j.times[i].started)
      out.push(["start", L("In progress", "施工中") + " · " + stages.value[i]]);
    out.push([
      "next",
      i === 4
        ? status.value[3]
        : L("Next", "下一道") + " · " + stages.value[i + 1],
    ]);
  }
  return [...out, ["hold", status.value[5]]];
}
function pick(j, e) {
  const value = e.target.value;
  e.target.value = "current";
  if (!choices(j).some(([k]) => k === value)) return;
  if (value === "hold" || value === "active") return toggleHold(j);
  open(j, 0, true);
  if (value !== "dates") transition.value = value;
}
function applyStatus(j) {
  const k = transition.value;
  if (!choices(j).some(([v]) => v === k))
    return fail("Reopen the job.", "请重新打开工单。");
  err.value = "";
  if (k === "delivery") delivery(j);
  if (k === "start") startStep(j);
  if (k === "next") done(j);
  if (k === "approve" || k === "rework") signoff(j, k === "approve");
  if (!err.value) {
    selected.value = "";
    quick.value = false;
    transition.value = "";
  }
}
const quick = ref(false);
function canDate(j) {
  return (
    !j.archived &&
    !j.delivery &&
    !j.accepted &&
    !j.hold &&
    (supervisor.value || (admin.value && !!j.request))
  );
}
function canHold(j) {
  return (
    admin.value &&
    !j.archived &&
    !!j.start &&
    !j.request &&
    j.stage < 5 &&
    !j.accepted
  );
}
function toggleHold(j) {
  if (!canHold(j)) return;
  j.hold = !j.hold;
  record(j, "hold", status.value[state(j)], [j.supervisor, ...j.crew]);
}
function open(j, t = 0, compact = false) {
  transition.value = "";
  quick.value = compact === true;
  if (!j.id) return;
  if (t === 3 && messaging.value) readThread(j);
  else if (j.archived) t = 2;
  else if (worker.value) t = 1;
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
    channel: "message",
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
  if (!l.j.id) return;
  if (
    finance.value ||
    (["draft", "send", "area", "accept"].includes(l.type) &&
      admin.value &&
      l.j.accepted)
  )
    go(3);
  open(l.j, l.type === "note" && messaging.value ? 3 : 0);
}
function fail(a, b) {
  err.value = L(a, b);
}
function finishChange(j) {
  if (!quick.value) return open(j);
  selected.value = "";
  quick.value = false;
}
function change(j, action) {
  if (j.archived) return;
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
  if (j.archived) return;
  if (action === "withdraw" && r?.by === me.value) {
    j.request = null;
    record(j, action, range(r), [admin.value ? j.supervisor : 0]);
    Object.assign(j.log[0], {
      before: range(r),
      after: range(j),
      reason: r.reason,
    });
    return finishChange(j);
  }
  if (action === "approve" && r && r.by !== me.value) {
    const old = range(j);
    if (!j.original) j.original = r.start;
    else j.changes++;
    j.start = r.start;
    j.finish = r.finish;

    j.request = null;
    record(j, action, old + " → " + range(j), [r.by]);
    Object.assign(j.log[0], { before: old, after: range(j), reason: r.reason });
    return finishChange(j);
  }
  if (!d.reason.trim()) return fail("Enter a reason.", "请填写原因。");
  if (action === "reject" && r && r.by !== me.value) {
    j.request = null;
    record(j, action, range(r) + " · " + d.reason, [r.by]);
    Object.assign(j.log[0], {
      before: range(r),
      after: range(j),
      reason: d.reason,
    });
    return finishChange(j);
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
    Object.assign(j.log[0], {
      before: range(r || j),
      after: range(d),
      reason: d.reason,
    });
    finishChange(j);
  }
}
function delivery(j) {
  const d = draft.value;
  if (
    !admin.value ||
    !j.start ||
    j.archived ||
    j.delivery ||
    j.request ||
    j.hold
  )
    return;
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
  if (
    j.delivery &&
    d.times.some(
      (v, i) =>
        v.slice(0, 10) < j.start ||
        (j.times[i].started &&
          (v !== j.times[i].at || d.crew[i] !== j.crew[i])),
    )
  )
    return fail(
      "Check the start date and locked stages.",
      "请核对开工日期及已开工工序。",
    );
  const diff = [];
  if (!forClient(j.c).includes(d.supervisor))
    return fail("Select an active supervisor", "请选择有效主管");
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
function unsaved(j) {
  if (
    admin.value &&
    j.times.some(
      (t, i) =>
        t.at !== draft.value.times[i] || j.crew[i] !== draft.value.crew[i],
    )
  ) {
    fail("Save assignments & times first.", "请先保存指派与时间。");
    return true;
  }
}
function startStep(j) {
  if (unsaved(j)) return;
  const i = j.stage,
    t = j.times[i];
  if (
    !t ||
    t.done ||
    t.started ||
    j.archived ||
    j.hold ||
    !j.delivery ||
    !(admin.value || j.crew[i] === me.value)
  )
    return;
  if (j.delivery > stamp())
    return fail("Delivery is still in the future.", "尚未到送料时间。");
  t.started = stamp();
  record(j, "started", "#" + (i + 1) + " · " + date(t.started), [
    0,
    j.supervisor,
  ]);
}
function done(j) {
  if (unsaved(j)) return;
  if (
    !j.delivery ||
    j.hold ||
    j.stage >= 5 ||
    !(admin.value || j.crew[j.stage] === me.value)
  )
    return;
  if (j.delivery > stamp())
    return fail("Delivery is still in the future.", "尚未到送料时间。");
  if (j.times[j.stage].done) return;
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
    j.times[4].started = "";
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
function area(j, value = draft.value.area) {
  if (j.pay) return;
  if (!j.accepted || j.invoice || !(finance.value || admin.value)) return;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0)
    return fail("Enter a valid area in m².", "请填写有效面积。");
  if (n > 1e7) return fail("Check area in m²", "请核对平方米面积");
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
  if (!Number.isFinite(j.area * r) || Math.round(j.area * r * 100) < 1)
    return fail("Check the total", "请核对金额");
  j.invoice.billTo = clientName(j);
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
  if (
    !admin.value ||
    !d.name?.trim() ||
    !d.site?.trim() ||
    !forClient(d.c).includes(d.supervisor) ||
    !activeClients.value.some((c) => c.i === d.c)
  )
    return fail("Complete all fields.", "请填全资料。");
  d.order = d.order?.trim() || "";
  if (
    d.order &&
    [
      ...db.value.jobs.flatMap((x) => [x.id, x.order]),
      "GY-" + (2108 + db.value.jobs.length),
    ].some((x) => x && x.toLowerCase() === d.order.toLowerCase())
  )
    return fail("Work order already imported", "已导入该工单");
  const j = job(
    db.value.jobs.length,
    d.name.trim(),
    d.site.trim(),
    d.start || today,
    d.supervisor,
  );
  j.c = d.c;
  j.order = d.order;
  j.task = d.task?.trim() || "";
  j.siteNotes = d.siteNotes?.trim() || "";
  j.source = d.imported ? "email" : "manual";
  if (!d.start) j.start = j.original = j.finish = "";
  while (db.value.jobs.some((x) => x.order === j.id || x.id === j.id))
    j.id = "GY-" + (Number(j.id.slice(3)) + 1);
  db.value.jobs.push(j);
  record(
    j,
    d.imported ? "import" : "create",
    [d.order, clientName(j), j.site, date(j.start), who(j.supervisor)].join(
      " · ",
    ),
    [j.supervisor],
  );
  go(0);
  open(j);
}
const saved = sessionStorage.getItem(key + ".login");
if (saved !== null) {
  const id = Number(saved);
  if (saved !== "out" && db.value.staff[id] && !db.value.staff[id].disabled) {
    me.value = id;
    page.value = visible.value[0];
  } else auth.value = { email: "", password: "", signup: false };
}
function sync(e) {
  if (e.key !== key || !e.newValue) return;
  const next = JSON.parse(localStorage.getItem(key));
  const comparable = (x) =>
    JSON.stringify(x, (k, v) => (k === "read" ? undefined : v));
  const stale =
    current.value &&
    comparable(current.value) !==
      comparable(next.jobs.find((x) => x.id === selected.value));
  db.value = next;
  if (db.value.staff[me.value]?.disabled) {
    go(0);
    auth.value = { email: "", password: "", signup: false };
    sessionStorage.setItem(key + ".login", "out");
    err.value = L("Account disabled", "账号已停用");
    return;
  }
  if (
    stale &&
    tab.value === 3 &&
    !quick.value &&
    current.value &&
    messaging.value
  ) {
    const j = current.value;
    if (j.supervisor === draft.value.supervisor) {
      readThread(j);
      return;
    }
  }
  if (stale) {
    selected.value = "";
    flash(
      L("Job updated. Reopen for current details.", "工单已更新，请重新打开。"),
    );
  }
}
window.addEventListener("storage", sync);
onUnmounted(() => window.removeEventListener("storage", sync));
watch(
  db,
  () => {
    const data = JSON.stringify(db.value);
    if (data !== localStorage.getItem(key)) localStorage.setItem(key, data);
  },
  {
    deep: true,
    immediate: true,
  },
);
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
    <form v-if="auth" class="auth" @submit.prevent="login">
      <button type="button" class="lang" @click="toggleLanguage">
        {{ en ? "中文" : "English" }}
      </button>
      <h1>BuildSync · Gyprock</h1>
      <small>{{
        L("Local demo. Use test details only.", "本地演示，请使用测试资料。")
      }}</small>
      <template v-if="auth.signup"
        ><label
          >{{ L("Name", "姓名") }}<input required v-model="auth.name" /></label
        ><label
          >{{ L("Phone", "电话")
          }}<input required v-model="auth.phone" /></label
        ><label
          >{{ L("Invitation code", "邀请码")
          }}<input required v-model="auth.code" /></label
      ></template>
      <label
        >{{ L("Email", "邮箱")
        }}<input type="email" required v-model="auth.email" /></label
      ><label
        >{{ L("Password", "密码")
        }}<input type="password" required minlength="8" v-model="auth.password"
      /></label>
      <p role="alert">{{ err }}</p>
      <button class="primary my-4">
        {{ auth.signup ? L("Register", "注册") : L("Sign in", "登录") }}
      </button>
      <button
        type="button"
        @click="
          auth.signup = !auth.signup;
          err = '';
        "
      >
        {{
          auth.signup
            ? L("Back to sign in", "返回登录")
            : L("Use invitation", "使用邀请码")
        }}
      </button>
      <button
        class="btn mt-4"
        type="button"
        @click="
          auth = null;
          me = 0;
          switchRole();
        "
      >
        {{ L("Open admin demo", "进入管理员演示") }}
      </button>
    </form>
    <template v-else>
      <div v-if="feedback" class="toast">{{ feedback }}</div>
      <div
        v-if="member && admin"
        class="shade overlay"
        @click.self="member = null"
      >
        <form class="auth" @submit.prevent="saveMember">
          <h2>{{ L("Edit contact", "编辑联系人") }}</h2>
          <label
            >{{ L("Name", "姓名")
            }}<input v-model="member.name" required /></label
          ><label
            >{{ L("Email", "邮箱")
            }}<input v-model="member.email" type="email" required /></label
          ><label
            >{{ L("Phone", "电话") }}<input v-model="member.phone" required
          /></label>
          <div class="tools">
            <button type="button" class="btn" @click="member = null">
              {{ L("Cancel", "取消") }}</button><button class="primary">
              {{ L("Save", "保存") }}
            </button>
          </div>
        </form>
      </div>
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
          }}</b
          ><b v-if="i === 8 && messageCount" class="count">{{
            messageCount
          }}</b>
        </button>
        <div class="mt-auto p-3">
          <small>{{ L("Demo workspace", "模拟工作区") }} · AWST</small
          >{{ who(me) }}<small>{{ roles[me] }}</small
          ><button class="btn mt-3" @click="signOut">
            {{ L("Sign out", "退出登录") }}
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button class="menuToggle" @click="menu = true"><Menu /></button
          ><b>Gyprock</b
          ><button class="lang" @click="toggleLanguage">
            {{ en ? "中文" : "English" }}
          </button>
          <span v-if="db.staff[me].hash"
            >{{ who(me) }}
            <button @click="signOut">{{ L("Sign out", "退出") }}</button></span
          ><select
            v-else
            aria-label="Demo role"
            v-model="me"
            @change="switchRole"
          >
            <option
              v-for="(p, i) in db.staff.slice(0, 7)"
              :disabled="p.disabled"
              :value="i"
            >
              {{ roles[i] }} · {{ p.name }}
            </option>
          </select>
          <button v-if="messaging" aria-label="Messages" @click="go(8)">
            <MessageSquare />{{ messageCount || "" }}</button
          ><button @click="go(1)"><Bell />{{ unread.length || "" }}</button>
        </header>
        <section>
          <div class="tools">
            <h1 class="mr-auto">{{ pages[page] }}</h1>
            <div class="scheduleViews" v-if="!page">
              <button
                :aria-pressed="viewMode === 'list'"
                @click="viewMode = 'list'"
              >
                {{ L("List", "列表") }}</button><button
                :aria-pressed="viewMode === 'week'"
                @click="viewMode = 'week'"
              >
                {{ L("Week", "周视图") }}</button
              ><button
                :aria-pressed="viewMode === 'month'"
                @click="viewMode = 'month'"
              >
                <CalendarDays />{{ L("Month", "月历") }}
              </button>
            </div>
            <button
              class="primary"
              v-if="admin && page === 0"
              @click="intake()"
            >
              <Plus />{{ L("New job", "新建工单") }}
            </button>
          </div>
          <Payroll
            v-if="page === 7 && (finance || admin)"
            :jobs="db.jobs"
            :who="who"
            :stages="stages"
            :money="money"
            :date="date"
            :stamp="stamp"
            :actor="who(me)"
            :audit="audit"
            :area="area"
          /><template v-else-if="page === 0 || page === 3">
            <div class="tools">
              <label class="search"
                ><Search /><input
                  type="search"
                  v-model="q"
                  :placeholder="
                    L('Project, site or work order', '项目、地址或工单')
                  "
              /></label>
              <select v-if="admin || finance" v-model="clientFilter">
                <option :value="-1">{{ L("All clients", "全部客户") }}</option>
                <option
                  v-for="{ c, i } in db.companies
                    .map((c, i) => ({ c, i }))
                    .filter((x) => x.c)"
                  :value="i"
                >
                  {{ c }}
                </option>
              </select>
              <button
                v-if="!page && admin"
                class="btn"
                @click="
                  archive = !archive;
                  filter = 'all';
                "
              >
                {{
                  archive
                    ? L("Back to schedule", "返回排期")
                    : L("Archived", "已归档")
                }}
              </button>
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
            <component
              :is="viewMode === 'week' ? WeekBoard : MonthBoard"
              :client-name="clientName"
              :status="status"
              :state="state"
              v-if="viewMode !== 'list' && !page"
              :rows="rows"
              :today="today"
              :day="day"
              :date="date"
              :worker="worker"
              :visible="tradeVisible"
              :stages="stages"
              :who="who"
              :open="open"
              :progress="progress"
            />
            <article v-else>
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
                    >{{ j.name
                    }}<small>{{ j.order || j.id }} · {{ j.site }}</small
                    ><small v-if="!worker"
                      >{{ clientName(j) }} · {{ who(j.supervisor) }}</small
                    ></span
                  >
                </button>
                <template v-if="!page && !worker"
                  ><div>
                    <small class="mob">{{
                      L("Start date", "开工日期")
                    }}</small><button
                      class="dateLink"
                      :title="
                        canDate(j)
                          ? L('Review dates', '调整日期')
                          : j.delivery
                            ? L(
                                'Dates locked after delivery booking',
                                '送料已登记，日期已锁定',
                              )
                            : L(
                                'Supervisor requests date changes',
                                '由主管发起改期',
                              )
                      "
                      :disabled="!canDate(j) && !j.changes"
                      @click="canDate(j) ? open(j, 0, true) : open(j, 2)"
                    >
                      <i
                        v-if="j.request || j.changes"
                        :class="['mark', { amber: j.request }]"
                      ></i
                      >{{
                        j.start ? date(j.start) : L("Set dates", "设置日期")
                      }}
                    </button>
                    <button
                      class="finishLink"
                      :disabled="!canDate(j)"
                      @click="open(j, 0, true)"
                    >
                      {{ L("Est. finish", "预计完工") }}
                      {{ date(j.finish) }}</button
                    ><button
                      class="historyLink"
                      v-if="j.changes && canDate(j)"
                      @click="open(j, 2)"
                    >
                      {{ L("History", "历史") }}
                    </button>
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
                    {{
                      j.area ? j.area + " m²" : L("Awaiting area", "等待面积")
                    }}
                  </div>
                  <div>{{ date(stamp(j.due)) }}</div></template
                >
                <div>
                  <select
                    v-if="!page && choices(j).length"
                    class="directStatus"
                    :value="'current'"
                    :aria-label="L('Job status', '工单状态')"
                    @change="pick(j, $event)"
                  >
                    <option value="current" disabled>
                      {{ status[state(j)] }}
                    </option>
                    <option
                      v-for="[k, title] in choices(j)"
                      :key="k"
                      :value="k"
                    >
                      {{ title }}
                    </option>
                  </select>
                  <span
                    v-else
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
                          ? j.hold
                            ? L("On hold", "暂停")
                            : j.crew[j.stage] === me
                              ? L("Your turn", "轮到你")
                              : L("View stages", "查看工序")
                          : status[state(j)]
                    }}</span><button
                    v-if="!page"
                    class="stageMeter"
                    @click="open(j, 1)"
                  >
                    <progress :value="stats(j).pct" max="100"></progress
                    >{{ progress(j) }}</button
                  ><small v-if="j.request">{{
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
          <Directory
            v-else-if="page === 5 && admin"
            v-model="clientId"
            :db="db"
            :log="directoryLog"
            :toast="(s) => flash(tr(s))"
            @open="open"
            v-slot="{ archived }"
          >
            <h3>{{ L("Supervisors & invitations", "现场主管与邀请") }}</h3>
            <form v-if="!archived" @submit.prevent="invite">
              <input
                type="email"
                v-model="inviteEmail"
                required
                :placeholder="L('Supervisor email', '主管邮箱')"
              /><button class="primary">
                {{ L("Create invitation", "生成邀请") }}
              </button>
            </form>
            <small>{{
              L(
                "Demo only. Sign out to register using the invited email and code.",
                "模拟邀请，退出后用受邀邮箱和邀请码注册。",
              )
            }}</small>
            <div
              v-for="iv in db.invites.filter((p) => p.client === clientId)"
              class="person"
            >
              <span
                >{{ iv.email
                }}<small
                  >{{ L("Invitation code", "邀请码") }}
                  <b class="inviteCode">{{ iv.code }}</b></small
                ></span
              ><button class="btn" @click="revoke(iv)">
                {{ L("Revoke", "撤销") }}
              </button>
            </div>
            <div v-for="p in linked(clientId)" class="person">
              <span
                >{{ p.name }}<small>{{ p.email }} · {{ p.phone }}</small></span
              ><button class="btn" @click="member = { ...p }">
                {{ L("Edit", "编辑") }}</button
              ><button class="btn" @click="disable(p.i)">
                {{ p.disabled ? L("Enable", "启用") : L("Disable", "停用") }}
              </button>
            </div>
          </Directory>
          <article v-else-if="page === 6 && admin" class="imports">
            <div class="item">
              <strong>{{ L("Email imports", "邮件导入") }}</strong><small>{{
                L(
                  "Gyprock · Demo feed · Matched by work order number",
                  "Gyprock · 模拟解析数据 · 按工单号去重",
                )
              }}</small>
            </div>
            <div class="columns gridHead">
              <span>{{ L("Project / Order", "项目 / 工单") }}</span><span>{{
                L("Site / Start", "地址 / 开工")
              }}</span
              ><span>{{ L("Status", "状态") }}</span
              ><span>{{ L("Action", "操作") }}</span>
            </div>
            <div class="item columns" v-for="m in db.mail">
              <div>
                {{ m.name }}<small>{{ m.code }} · {{ clientName(m) }}</small>
              </div>
              <div>
                {{ m.site || L("Missing address", "地址缺失")
                }}<small>{{ date(m.start) }}</small>
              </div>
              <span>{{
                existing(m)
                  ? existing(m).order === m.code
                    ? L("Imported", "已导入")
                    : L("Duplicate", "重复工单")
                  : m.c < 0 || !m.site
                    ? L("Incomplete", "信息不完整")
                    : L("Awaiting review", "待核对")
              }}</span><button class="btn" @click="intake(m)">
                {{
                  existing(m)
                    ? L("View job", "查看工单")
                    : L("Review import", "核对导入")
                }}
              </button>
            </div>
          </article>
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
              ><span
                >{{ p.email }}<small>{{ p.phone }}</small></span
              ><button class="btn" @click="member = { ...p, i }">
                {{ L("Edit", "编辑") }}
              </button>
            </div>
            <h3>
              {{
                L("Invoice draft delay after sign-off", "验收后开票等待时间")
              }}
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
          <article v-else-if="page === 8 && messaging" class="mailRoom">
            <div class="tools p-4">
              <input
                v-model="q"
                type="search"
                :placeholder="L('Search jobs or messages', '搜索工单或消息')"
              />
              <button
                class="btn"
                :class="{ chosen: onlyUnread }"
                @click="onlyUnread = !onlyUnread"
              >
                {{
                  onlyUnread
                    ? L("Show all", "显示全部")
                    : L("Unread only", "仅看未读")
                }}
                · {{ messageCount }}
              </button>
              <button
                class="btn"
                :disabled="!messageCount"
                @click="scope.forEach(readThread)"
              >
                {{ L("Mark all as read", "全部已读") }}
              </button>
            </div>
            <p class="px-4 pb-3 text-sm">
              {{
                L(
                  "Select a job to view or start a conversation.",
                  "选择工单，查看或发起沟通。",
                )
              }}
            </p>
            <button
              v-for="j in inbox"
              :key="j.id"
              class="threadRow"
              @click="open(j, 3)"
            >
              <span
                ><b>{{ j.name }}</b>
                <small
                  >{{ j.order || j.id }} · {{ clientName(j) }} ·
                  {{ who(admin ? j.supervisor : 0) }}</small
                ></span
              >
              <span class="preview">{{
                messages(j)[0]?.text || L("No messages yet", "暂无留言")
              }}</span>
              <small
                >{{
                  j.delivery || j.archived
                    ? L("Read only", "只读")
                    : date(messages(j)[0]?.time)
                }}
                <b v-if="unseen(j).length" class="count">{{
                  unseen(j).length
                }}</b></small
              >
            </button>
            <p v-if="!inbox.length" class="p-5">
              {{ L("No matching conversations", "暂无匹配的会话") }}
            </p>
          </article>
          <article v-else>
            <div class="tools p-4" v-if="page === 1">
              <button class="btn" @click="onlyUnread = !onlyUnread">
                {{
                  onlyUnread
                    ? L("Show all", "显示全部")
                    : L("Unread only", "仅看未读")
                }}</button
              ><template v-if="messaging && upcoming.length"
                ><small>{{
                  L("Starts today or within two days", "今起三天内开工")
                }}</small
                ><button class="btn" v-for="j in upcoming" @click="open(j)">
                  {{ j.name }} · {{ date(j.start) }}
                </button></template
              >
            </div>
            <div v-if="page === 2" class="tools p-4">
              <input
                type="search"
                v-model="q"
                :placeholder="L('Search activity', '搜索记录')"
              /><button class="btn" @click="exportLog(logRows)">
                {{ L("Export CSV", "导出 CSV") }}
              </button>
            </div>
            <button
              v-if="page === 1"
              class="btn m-4"
              @click="unread.forEach((l) => l.read.push(me))"
            >
              {{ L("Mark all as read", "全部已读") }}
            </button>
            <component
              :is="page === 1 ? 'button' : 'div'"
              class="log"
              v-for="l in page === 1
                ? onlyUnread
                  ? unread
                  : notices
                : logRows"
              v-on="page === 1 ? { click: () => notify(l) } : {}"
            >
              <span class="avatar">{{ (l.actor || who(l.by))[0] }}</span>
              <div>
                <b v-if="page === 1 && !l.read.includes(me)">● </b
                >{{ l.j.name }} · {{ txt[l.type]
                }}<small>{{ l.actor || who(l.by) }} · {{ l.text }}</small
                ><small v-if="page === 2"
                  >{{ l.company || "—" }} · {{ roleName(l) }} ·
                  {{ l.email || "—" }} · {{ L("Signed in", "登录") }}
                  {{ date(l.loginAt) }} {{ l.reason || "" }}</small
                >
              </div>
              <small>{{ date(l.time) }}</small>
            </component>
            <p
              class="p-6"
              v-if="
                !(page === 1 ? (onlyUnread ? unread : notices) : logRows).length
              "
            >
              {{ L("Nothing here yet", "暂无记录") }}
            </p>
          </article>
        </section>
      </main>
      <div
        v-if="selected"
        class="shade overlay"
        :class="{ compact: quick }"
        @keydown.esc="selected = ''"
        @click.self="selected = ''"
      >
        <div class="drawer">
          <h2>
            {{ current?.name || L("New job", "新建工单")
            }}<button class="ml-auto" @click="selected = ''"><X /></button>
          </h2>
          <template v-if="selected === 'new'"
            ><label
              >{{ L("Client", "客户")
              }}<select
                v-model="draft.c"
                @change="draft.supervisor = forClient(draft.c)[0] ?? -1"
              >
                <option :value="-1" disabled>
                  {{ L("Select client", "选择客户") }}
                </option>
                <option v-for="c in activeClients" :value="c.i">
                  {{ c.name }}
                </option>
              </select></label
            >
            <small>{{ draft.order }} · Gyprock</small
            ><label
              >{{ L("Job name", "项目名")
              }}<input v-model="draft.name" /></label
            ><label
              >{{ L("Site address", "施工地址")
              }}<input v-model="draft.site" /></label
            ><label
              >{{ L("Start date", "开工日期")
              }}<input type="date" v-model="draft.start" /><small
                v-if="draft.start"
                >{{ L("5 days · Finish", "5 天 · 预计完工") }}
                {{ date(day(draft.start, 4)) }}</small
              ></label
            ><small>{{
              L(
                "Site supervisor · leave start blank if unscheduled",
                "现场主管 · 待排期时可留空开工日期",
              )
            }}</small
            ><select v-model="draft.supervisor">
              <option disabled :value="-1">
                {{
                  L("Assign a supervisor in Clients", "请先在客户管理添加主管")
                }}
              </option>
              <option v-for="i in forClient(draft.c)" :value="i">
                {{ who(i) }}
              </option></select
            ><label
              >{{ L("Work order number", "外部工单号")
              }}<input
                v-model="draft.order"
                maxlength="60"
                :readonly="draft.imported" /></label
            ><label
              >{{ L("Scope of work", "施工任务")
              }}<input
                v-model="draft.task"
                maxlength="240"
                placeholder="Gyprock" /></label
            ><label
              >{{ L("Site instructions & notes", "施工安排及备注")
              }}<textarea
                v-model="draft.siteNotes"
                maxlength="1500"
              ></textarea></label
            ><button class="primary" @click="create">
              {{ L("Create job", "创建工单") }}
            </button></template
          >
          <template v-for="j in current ? [current] : []" :key="j.id">
            <small>{{ j.id }} · {{ j.order }} · {{ j.site }} · AWST</small>
            <div v-if="!quick && page !== 3" class="jobFacts">
              <b
                >Gyprock ·
                {{ j.task || L("Plasterboard works", "石膏板施工") }}</b
              >
              <p v-if="j.siteNotes">{{ j.siteNotes }}</p>
              <small v-if="!worker"
                >{{ L("Last updated", "最近更新") }} ·
                {{
                  date(
                    j.log.find((l) => admin || l.by === me || l.to.includes(me))
                      ?.time,
                  )
                }}
                AWST</small
              >
            </div>
            <p v-if="!worker" class="my-3">
              {{ clientName(j) }} · {{ who(j.supervisor) }}
            </p>
            <button
              v-if="!quick && tab !== 3 && admin && !j.delivery && !j.request"
              class="btn"
              @click="archiveJob(j)"
            >
              {{
                j.archived
                  ? L("Restore job", "恢复工单")
                  : L("Archive job", "归档工单")
              }}
            </button>
            <div v-if="transition" class="statusForm">
              <b
                >{{ status[state(j)] }} →
                {{ choices(j).find(([v]) => v === transition)?.[1] }}</b
              >
              <label v-if="transition === 'delivery'"
                >{{
                  L(
                    "Materials due on site · locks dates",
                    "材料到场时间 · 将锁定排期",
                  )
                }}<input type="datetime-local" v-model="draft.delivery"
              /></label>
              <label v-else-if="transition === 'rework'"
                >{{
                  L(
                    "Reopen sanding · reason required",
                    "重新打开打磨工序 · 必填原因",
                  )
                }}<textarea v-model="draft.reason" />
              </label>
              <p v-else-if="transition === 'approve'">
                {{
                  L(
                    "Release this job for invoicing and payroll review.",
                    "验收后将进入开票和工资审核流程。",
                  )
                }}
              </p>
              <p v-else>
                {{
                  transition === "next"
                    ? L("Record completion for", "确认完成")
                    : L("Record start for", "确认开工")
                }}
                {{ stages[j.stage] }} · {{ who(j.crew[j.stage]) }} ·
                {{ date(stamp()) }}
              </p>
              <div class="tools">
                <button class="btn" @click="selected = ''">
                  {{ L("Cancel", "取消") }}</button><button
                  class="primary"
                  @click="applyStatus(j)"
                >
                  {{ L("Confirm status", "确认状态") }}
                </button>
              </div>
            </div>
            <template v-else-if="page === 3">
              <p>
                {{ L("Bill to", "收票客户") }} ·
                {{ j.invoice?.billTo || clientName(j) }}
              </p>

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
                  :disabled="!!j.invoice || !!j.pay"
              /></label>
              <small v-if="j.pay">{{
                L("Area locked by payroll", "工资审核已锁定面积")
              }}</small><button
                v-if="!j.invoice && !j.pay"
                class="btn"
                @click="area(j)"
              >
                {{ L("Simulate API response", "模拟接口返回") }}
              </button>
              <template v-if="j.invoice"
                ><label
                  >{{
                    L("Rate (AUD / m², ex GST)", "单价（澳元 / m²，不含 GST）")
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
                  {{ L("Sent · demo", "已模拟发送") }}
                  {{ date(j.invoice.sent) }}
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
              <div v-if="!quick && !worker && !j.archived" class="tools mt-4">
                <button
                  v-for="(s, i) in [
                    L('Schedule', '排期'),
                    L('Stages', '工序'),
                    L('History', '历史'),
                    L('Messages', '沟通记录'),
                  ]"
                  class="btn"
                  :class="{ chosen: tab === i }"
                  @click="threadTab(j, i)"
                >
                  {{ s }}
                </button>
              </div>
              <template v-if="tab === 0 && !worker">
                <div v-if="!quick" class="box">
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
                  <template v-if="supervisor && j.request.by === 0"
                    ><input
                      v-model="draft.reason"
                      :placeholder="L('Reason if declining', '拒绝原因')"
                    /><button class="btn" @click="change(j, 'reject')">
                      {{ L("Decline alternative", "拒绝替代日期") }}
                    </button></template
                  >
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
                      }}<input
                        type="date"
                        v-model="draft.start"
                        @change="
                          draft.finish = draft.start ? day(draft.start, 4) : ''
                        " /></label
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
                <div
                  v-if="
                    !quick &&
                    admin &&
                    j.start &&
                    !j.delivery &&
                    !j.request &&
                    !j.hold
                  "
                >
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
                  v-if="!quick && canHold(j)"
                  class="btn my-3"
                  @click="toggleHold(j)"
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
                <button v-if="!quick" class="btn mt-3" @click="threadTab(j, 3)">
                  <MessageSquare />{{ L("Messages", "沟通记录") }} ·
                  {{ messages(j).length }}
                </button>
              </template>
              <template v-if="tab === 3 && messaging">
                <div v-if="!j.archived && !j.delivery" class="compose">
                  <label
                    >{{ L("To", "接收人") }} · {{ who(admin ? j.supervisor : 0)
                    }}<select v-model="draft.channel">
                      <option v-for="(name, k) in channels" :value="k">
                        {{ name }}
                      </option>
                    </select></label
                  >
                  <textarea
                    v-model="draft.note"
                    rows="3"
                    maxlength="2000"
                    :placeholder="L('Write a job message…', '填写项目留言…')"
                  ></textarea>
                  <small>{{
                    L(
                      "Shared in this demo only. No external messages are sent.",
                      "仅在演示中共享，不实际发送邮件或短信。",
                    )
                  }}</small>
                  <button
                    class="primary"
                    :disabled="!draft.note.trim()"
                    @click="sendNote(j)"
                  >
                    {{
                      draft.channel === "message"
                        ? L("Send message", "发送留言")
                        : L("Share record", "共享记录")
                    }}
                  </button>
                </div>
                <p v-else class="box">
                  {{
                    L(
                      "Read only · delivery booked or job archived",
                      "只读 · 已登记送料或已归档",
                    )
                  }}
                </p>
                <div
                  v-for="l in messages(j)"
                  class="history chatEntry"
                  :class="{ mine: l.by === me }"
                >
                  <b
                    >{{ l.actor || who(l.by) }} →
                    {{ l.recipient || who(l.to[0]) || "—" }}</b
                  >
                  <small
                    >{{ channels[l.channel] || txt.note }} ·
                    {{ date(l.time) }} AWST
                    {{
                      l.by === me
                        ? l.read.includes(l.to[0])
                          ? L("· Read", "· 已读")
                          : L("· Unread", "· 未读")
                        : ""
                    }}</small
                  >
                  <p>{{ l.text }}</p>
                </div>
                <p v-if="!messages(j).length">
                  {{ L("No messages yet", "暂无留言") }}
                </p> </template
              ><template v-if="tab === 1"
                ><div class="stageMeter">
                  <b
                    >{{
                      worker
                        ? L("My progress", "我的进度")
                        : L("Job progress", "工程进度")
                    }}
                    · {{ progress(j) }}</b
                  ><progress :value="stats(j).pct" max="100"></progress
                  ><small>{{
                    L("Completed stages · AWST", "按已完成工序计算 · 珀斯时间")
                  }}</small
                  ><small
                    v-if="!worker && j.times[4]?.at.slice(0, 10) > j.finish"
                    >{{ L("Beyond planned finish", "已超计划工期") }} ·
                    {{ date(j.times[4].at) }}</small
                  >
                </div>
                <label v-if="admin && !j.delivery && !j.request"
                  >{{ L("Site supervisor", "现场主管")
                  }}<select v-model="draft.supervisor">
                    <option v-for="i in forClient(j.c)" :value="i">
                      {{ who(i) }}
                    </option>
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
                      >{{ j.times[i]?.done ? date(j.times[i].done) : "" }}
                      {{
                        j.times[i]?.done
                          ? L("Done", "已完成")
                          : j.stage === i && j.delivery
                            ? j.hold
                              ? L("On hold", "已暂停")
                              : j.times[i]?.started
                                ? L("In progress", "施工中")
                                : L("Current stage", "当前工序")
                            : L("Planned", "计划")
                      }}</small
                    >
                    <small v-if="!j.delivery && j.start"
                      >{{ L("Provisional", "暂定") }} ·
                      {{ date(day(j.start, i) + "T08:00") }}</small
                    >
                    <div
                      class="pair"
                      v-if="
                        admin &&
                        i >= j.stage &&
                        !j.request &&
                        !j.times[i]?.started
                      "
                    >
                      <select v-model="draft.crew[i]">
                        <option v-for="x in [3, 4, 5]" :value="x">
                          {{ who(x) }}
                        </option></select
                      ><input
                        v-if="j.delivery"
                        type="datetime-local"
                        v-model="draft.times[i]"
                        :aria-label="stages[i]"
                      />
                    </div>
                    <p v-else>
                      {{ who(id) }} · {{ L("Planned", "计划") }}
                      {{ date(j.times[i]?.at) }}
                    </p>
                    <small v-if="j.times[i]?.started"
                      >{{ L("Started", "实际开工") }} ·
                      {{ date(j.times[i].started) }}</small
                    >
                    <button
                      class="btn mr-2"
                      v-if="
                        j.delivery &&
                        i === j.stage &&
                        !j.hold &&
                        (admin || worker) &&
                        !j.times[i]?.started
                      "
                      @click="startStep(j)"
                    >
                      {{ L("Start stage", "工序开工") }}
                    </button>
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
                ><button
                  class="btn my-3"
                  @click="exportLog(events.filter((l) => l.j.id === j.id))"
                >
                  {{ L("Export job history", "导出工单历史") }}</button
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
                  {{ txt[l.type] }} · {{ l.actor || who(l.by)
                  }}<small>{{ date(l.time) }} · {{ l.email }}</small
                  >{{ l.text }}
                </div></template
              >
              <template v-if="!quick && !worker"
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
    </template>
  </div>
</template>
<style scoped>
.threadRow {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  text-align: left;
  gap: 18px;
  padding: 18px;
  border-top: 1px solid #e6edf5;
  align-items: center;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.threadRow:hover,
.jobFacts,
.chatEntry.mine {
  background: #f2f7ff;
}
.threadRow small,
.jobFacts small {
  display: block;
  color: #657899;
}
.preview {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jobFacts,
.chatEntry,
.compose {
  padding: 12px;
  margin: 12px 0;
  border-radius: 9px;
  overflow-wrap: anywhere;
}
.chatEntry p,
.jobFacts p {
  white-space: pre-wrap;
}
.compose {
  border: 1px solid #dae5f2;
}
.compose .primary {
  margin-top: 10px;
}
@media (max-width: 680px) {
  .threadRow {
    grid-template-columns: 100%;
    gap: 6px;
  }
  .mailRoom input {
    width: 100%;
  }
}

.person {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  overflow-wrap: anywhere;
  border-top: 1px solid var(--border);
  padding: 12px 0;
}
.person span {
  margin-right: auto;
}
.gy select,
.gy .staff > * {
  min-width: 0;
  overflow-wrap: anywhere;
}
.gy .staff {
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto;
}
@media (max-width: 640px) {
  .gy .staff {
    grid-template-columns: 1fr;
  }
  .gy .tools > * {
    max-width: 100%;
  }
}

@media (max-width: 600px) {
  .scheduleViews {
    order: 3;
    width: 100%;
  }
  .scheduleViews button {
    flex: 1;
    justify-content: center;
  }
}
.scheduleViews {
  display: flex;
  gap: 3px;
  background: #e7edf6;
  border-radius: 10px;
  padding: 3px;
}
.scheduleViews button {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  font-size: 13px;
  color: #536583;
  border-radius: 8px;
}
.scheduleViews button[aria-pressed="true"] {
  background: white;
  color: #225ac7;
  box-shadow: 0 1px 3px #10244215;
}
.stageMeter {
  display: block;
  margin: 8px 0;
  font-size: 12px;
  color: #2a58a2;
  text-align: left;
  width: 100%;
}
.stageMeter progress {
  display: block;
  width: 100%;
  height: 6px;
  accent-color: #386bdd;
  margin: 6px 0;
}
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
.gy .compact {
  display: grid;
  place-items: center;
  padding: 12px;
}
.gy .compact .drawer {
  margin: 0;
  height: auto;
  max-height: 90dvh;
  border-radius: 16px;
  overflow: auto;
}
.statusForm {
  display: grid;
  gap: 14px;
  margin-top: 16px;
  font-size: 14px;
}
.gy .directStatus {
  color: #2457a7;
  background: #eef4ff;
  border: 0;
  cursor: pointer;
  padding: 7px 5px;
  font-size: 12px;
  font-weight: 600;
}
.gy .dateLink:enabled,
.historyLink {
  color: #235fc4;
}
.gy .finishLink,
.historyLink {
  font-size: 12px;
  display: block;
  text-align: left;
  margin-top: 4px;
}
.gy .finishLink {
  color: #637896;
}
.gy .dateLink:disabled,
.gy .finishLink:disabled {
  opacity: 1;
  cursor: default;
}
.gy .dateLink:enabled:hover,
.finishLink:enabled:hover {
  text-decoration: underline;
}
.gy div.log {
  cursor: default;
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
