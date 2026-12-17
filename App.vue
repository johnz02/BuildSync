<script setup>
import { snapshot, changeSummary, eventName } from "./locale.js";
import {
  memo,
  field,
  en,
  tr,
  toggleLanguage,
  weekday,
  monthLabel,
} from "./locale.js";
import { ref, computed, watch } from "vue";
import {
  Inbox,
  Users,
  CalendarDays,
  History,
  ArrowLeftRight,
  PanelLeft,
  Bell,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
  ChartNoAxesGantt,
  List,
  X,
  CalendarClock,
  Check,
  Building2,
  LogOut,
  ArrowRight,
  Clock3,
  Layers,
  Menu,
  PenLine,
} from "lucide-vue-next";
import Directory from "./Directory.vue";
import Building from "./Building.vue";
const base = ["Apex Homes", "Summit Living", "Westline Build"],
  names = ["陈昊", "林悦", "周宁", "张敏"],
  statuses = ["施工中", "已排期", "待排期", "已完工", "已暂停", "已取消"],
  pages = [
    "施工排期",
    "变更确认",
    "操作记录",
    "消息中心",
    "任务导入",
    "客户管理",
    "工种管理",
  ];
const day = 86400000,
  iso = (n) => new Date(n).toISOString().slice(0, 10),
  today = iso(Date.now() + 8 * 3600000),
  shift = (s, n) => iso(Date.parse(s) + day * n),
  delta = (a, b) => (Date.parse(a) - Date.parse(b)) / day,
  monday = shift(today, -((new Date(today).getUTCDay() + 6) % 7)),
  d = (n) => shift(monday, n),
  md = (s) =>
    en.value
      ? s.slice(5).split("-").reverse().join("/")
      : s.slice(5).replace("-", "/"),
  range = (t) => md(t.a) + " – " + md(t.b),
  now = () =>
    new Date(Date.now() + 8 * 3600000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
const people = names.map((name, i) => ({
  name,
  email: [
    "hao@build.test",
    "lin@apex.test",
    "zhou@summit.test",
    "min@westline.test",
  ][i],
  r: i,
}));
const seed = [
  "河畔公寓 · A 栋",
  "西岸联排别墅",
  "湖景住宅 · 二期",
  "中央商务中心",
  "松林独栋住宅",
  "北岸花园 · B 栋",
  "海湾公寓 · 一期",
  "绿洲住宅",
].map((name, i) => {
  let [l, h, c] = [
    [0, 3, 0],
    [1, 4, 1],
    [3, 5, 2],
    [2, 5, 0],
    [4, 6, 1],
    [0, 1, 2],
    [3, 6, 0],
    [7, 10, 1],
  ][i];
  return {
    id: i,
    name,
    c,
    address:
      [
        "18 River Rd, Applecross",
        "42 West St, Subiaco",
        "9 Lake Dr, Como",
        "88 St Georges Tce, Perth",
        "26 Pine St, Floreat",
        "31 North Rd, Stirling",
        "7 Bay View, Claremont",
        "12 Green St, Perth",
      ][i] + ", WA",
    task: ["石膏板安装", "天花吊顶", "隔墙施工"][i % 3],
    a: d(l),
    b: d(h),
    status: [0, 0, 1, 0, 1, 3, 1, 1][i],
    note: "进场前请联系现场负责人，确认材料已到位。",
    source: "Gyprock · 邮件解析模拟 #GY-" + (2108 + i),
    updated: today + " 08:00:00",
  };
});
const mail = ["滨海别墅", "南城公寓", "东区住宅", "河畔公寓 · A 栋"].map(
  (name, i) => ({
    name,
    code: i === 3 ? "GY-2108" : "WO-" + (3201 + i),
    c: i === 2 ? -1 : 0,
    address: [
      "22 Ocean Way, Perth",
      "",
      "8 Hill Rd, Perth",
      "18 River Rd, Applecross",
    ][i],
    a: i === 1 ? "" : d(3),
    b: i === 1 ? "" : d(6),
    task: "天花吊顶",
    cat: "Gyprock",
    note: "邮件解析 · 请核实施工安排",
  }),
);
seed.forEach((t, i) =>
  Object.assign(t, {
    base: { a: t.a, b: t.b },
    cat: "Gyprock",
    code: "GY-" + (2108 + i),
    group: i,
    rev: 0,
  }),
);
const key = "zhuxu-v5",
  state = ref(
    JSON.parse(localStorage.getItem(key) || "null") || {
      tasks: seed,
      mail,
      companies: base,
      invites: [],
      cats: ["Gyprock", "Painting", "Flooring"],
      logs: [],
      users: [],
      session: { ...people[0], login: now() },
    },
  ),
  user = computed(() => state.value.session),
  internal = computed(() => user.value?.r === 0);
const sessionKey = key + "-tab";
const storedSession = sessionStorage.getItem(sessionKey);
if (storedSession !== null) state.value.session = JSON.parse(storedSession);
if (state.value.session === undefined)
  state.value.session = { ...people[0], login: now() };
const demo = computed(() => people.some((p) => p.email === user.value?.email));
const companies = state.value.companies,
  tab = ref(0),
  body = ref(""),
  month = ref(false),
  cat = ref(""),
  inbox = ref(null),
  invite = ref(""),
  org = ref(0),
  audit = ref({}),
  only = ref(false);
const monthStart = computed(
  () => (week.value === 0 ? today : first.value).slice(0, 7) + "-01",
);
const monthDays = computed(() => {
  let s = monthStart.value;
  return Array.from({ length: 42 }, (_, i) =>
    shift(s, i - ((new Date(s).getUTCDay() + 6) % 7)),
  );
});
function move(n) {
  if (!month.value) week.value += n;
  else {
    let x = new Date(monthStart.value);
    x.setUTCMonth(x.getUTCMonth() + n);
    week.value = Math.ceil(delta(iso(+x), monday) / 7);
  }
}
function view(v) {
  if (v !== 2) archiveView.value = false;
  list.value = v === 2;
  month.value = v === 1;
}
const wait = (t) =>
  t.pending
    ? t.pending.r
      ? "待乙方确认"
      : "待甲方确认"
    : t.result || "无待办";
const history = computed(() =>
  state.value.logs.filter((l) => l.id === selected.value?.id),
);
const notices = computed(() =>
  state.value.logs.filter(
    (l) => l.id != null && allowed(l) && l.actor.r !== user.value.r,
  ),
);
const soon = computed(() =>
  scope.value.filter(
    (t) => t.status === 1 && t.a >= today && t.a <= shift(today, 3),
  ),
);
const unread = computed(() =>
  notices.value.filter((l) => !l.read.includes(user.value.email)),
);
function read(l) {
  if (!l.read.includes(user.value.email)) l.read.push(user.value.email);
}
function jump(l) {
  read(l);
  open(allJobs.value.find((t) => t.id === l.id));
  tab.value = l.action === "项目留言" ? 1 : 0;
}
function post() {
  if (selected.value?.archived) return;
  if (!body.value.trim()) return;
  log(selected.value, "项目留言", "", body.value.trim());
  body.value = "";
  toast("留言已发送");
}
const tradeIndex = ref(0);
watch(org, () => (invite.value = ""));
const clients = computed(() =>
  companies
    .map((name, id) => ({ name, id }))
    .filter((c) => c.name && !state.value.retired?.client[c.id]),
);
const trades = computed(() =>
  state.value.cats.filter((n, i) => n && !state.value.retired?.trade[i]),
);
function send() {
  if (!clients.value.some((c) => c.id === org.value)) return;

  let email = invite.value.toLowerCase().trim();
  if (
    [...state.value.users, ...people, ...state.value.invites].some(
      (p) => p.email === email,
    )
  )
    return toast("账号已存在或已邀请");
  state.value.invites.push({
    email,
    r: org.value + 1,
    code: crypto.randomUUID().slice(0, 8),
  });
  log(null, "邀请成员", companies[org.value] + " · " + email);
  invite.value = "";
  toast("模拟邀请已生成");
}
function duplicate(m) {
  return state.value.tasks.find((t) => t.code === m.code);
}
function prepare(m) {
  if (duplicate(m)) return open(duplicate(m));
  open(null, "核对导入");
  inbox.value = m;
  form.value = { ...m, status: m.a ? 1 : 2 };
}
function sibling(t) {
  open(null, "新增任务");
  Object.assign(form.value, {
    group: t.group,
    c: t.c,
    name: t.name,
    address: t.address,
    task: "",
    cat: t.cat,
  });
}
function csv(ls) {
  let header = [
    "序号",
    "操作时间 AWST",
    "登录时间",
    "操作人",
    "账号",
    "身份",
    "项目",
    "工单",
    "动作",
    "修改明细",
    "备注",
    "生效版本",
    "事件后快照",
  ];
  let lines = ls.map((l) => [
    l.seq,
    l.time,
    l.actor.login,
    l.actor.name,
    l.actor.email,
    role(l.actor),
    l.name,
    l.code,
    eventName(l.action),
    l.diff,
    memo(l),
    l.snapshot?.rev,
    snapshot(l.snapshot),
  ]);
  let data = [header, ...lines]
    .map((row) =>
      row
        .map(
          (x, index) =>
            '"' +
            String(
              row !== header && index === 10
                ? (x ?? "")
                : typeof x === "string" && !x.startsWith("{")
                  ? tr(x)
                  : (x ?? ""),
            )
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", data], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "BuildSync-" + today + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const page = ref(0),
  week = ref(0),
  list = ref(false),
  company = ref(-1),
  filter = ref(-1),
  q = ref(""),
  pop = ref(""),
  panel = ref(""),
  selected = ref(),
  form = ref({}),
  reason = ref(""),
  register = ref(false),
  auth = ref({ r: 1 }),
  error = ref(""),
  msg = ref(""),
  mobile = ref(false);
let timer;
function toast(s) {
  msg.value = s;
  clearTimeout(timer);
  timer = setTimeout(() => (msg.value = ""), 2600);
}
watch(
  state,
  () => {
    try {
      const { session, ...data } = state.value;
      sessionStorage.setItem(sessionKey, JSON.stringify(session));
      const raw = JSON.stringify(data);
      if (localStorage.getItem(key) !== raw) localStorage.setItem(key, raw);
    } catch {
      toast("本次更改未能保存到本机");
    }
  },
  { deep: true, immediate: true },
);
const narrow = matchMedia("(max-width:980px)"),
  compact = ref(narrow.matches);
narrow.onchange = (e) => {
  compact.value = e.matches;
  mobile.value = false;
  if (e.matches) view(2);
};
const dates = computed(() =>
    Array.from({ length: 7 }, (_, i) => d(week.value * 7 + i)),
  ),
  first = computed(() => dates.value[0]),
  last = computed(() => dates.value[6]);
const role = (p) =>
  p.r ? "甲方 · " + (p.company || companies[p.r - 1]) : "乙方 · 筑序工程";
function log(
  t,
  action,
  diff = "",
  memo = "",
  actor = user.value,
  time = now(),
) {
  state.value.logs.unshift({
    seq: state.value.logs.length + 1,
    read: [],
    code: t?.code,
    snapshot: t ? JSON.parse(JSON.stringify({ ...t, updated: time })) : null,
    id: t?.id,
    c: t?.c ?? actor.r - 1,
    name: t?.name || "账户",
    actor: {
      name: actor.name,
      email: actor.email,
      company: actor.r ? companies[actor.r - 1] : null,
      r: actor.r,
      login: actor.login,
    },
    action,
    diff,
    memo,
    time,
  });
  if (t) t.updated = time;
}
const period = (t) => (!t?.a ? "待排期" : t.a + " 至 " + t.b);
if (!state.value.logs.length) {
  seed.forEach((t, i) =>
    log(
      t,
      "导入施工任务",
      period(t),
      t.source,
      { ...people[0], login: d(-8) + " 07:00:00" },
      d(-8) + " 08:0" + i + ":00",
    ),
  );
  for (let i of [6, 2]) {
    let t = seed[i],
      r = i === 2 ? 3 : 0;
    t.pending = {
      a: shift(t.a, 1),
      b: shift(t.b, 1),
      r,
      reason: i === 2 ? "现场交接延后一天，请顺延进场。" : "材料到货时间调整。",
      name: names[r],
    };
    log(
      t,
      "提出改期",
      period(t) + " → " + period(t.pending),
      t.pending.reason,
      { ...people[r], login: today + " 07:30:00" },
      today + (i === 2 ? " 08:45:00" : " 08:15:00"),
    );
  }
  log(null, "登录演示账户");
}
function terminal(t) {
  return [3, 5].includes(t.status);
}
const backlog = computed(() =>
  scope.value.filter(
    (t) =>
      !t.a &&
      (company.value < 0 || t.c === company.value) &&
      matches(t) &&
      (!cat.value || cat.value === t.cat),
  ),
);
const actionable = computed(() =>
  pending.value.filter((t) => t.pending.r !== user.value.r),
);
const mine = ref(false);
function sync() {
  const raw = localStorage.getItem(key);
  if (!raw) return;
  const data = JSON.parse(raw);
  const current = state.value;
  const me = current.session;
  const member = data.users.find((p) => p.email === me?.email);
  if (member && me) me.name = member.name;
  const changed = JSON.stringify(current.tasks) !== JSON.stringify(data.tasks);
  const disabled =
    me && data.users.some((p) => p.email === me.email && p.disabled);
  companies.splice(0, companies.length, ...data.companies);
  Object.assign(current, { ...data, companies, session: disabled ? null : me });
  if (disabled) {
    go(0);
    error.value = "账号已停用";
    return;
  }
  if (changed && panel.value && selected.value) {
    const next = current.tasks.find((t) => t.id === selected.value.id);
    if (!next || JSON.stringify(next) !== JSON.stringify(selected.value)) {
      if (next && panel.value === "项目详情") {
        selected.value = next;
        reason.value = "";
      } else panel.value = "";
      toast("对方已更新此任务，请核对最新内容");
    } else selected.value = next;
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === key) sync();
});
if (
  user.value &&
  state.value.users.some((p) => p.email === user.value.email && p.disabled)
)
  state.value.session = null;
function inspect(t) {
  open(t, t.archived || t.pending || terminal(t) ? "项目详情" : "调整排期");
}
function showAction(t) {
  if (t.archived) return "查看详情";
  return t.pending
    ? "查看提案"
    : terminal(t)
      ? "查看详情"
      : t.a
        ? "调整排期"
        : "安排日期";
}

const allowed = (t) => internal.value || t.c === user.value?.r - 1;
const archiveView = ref(false);
const allJobs = computed(() => state.value.tasks.filter(allowed));
function renameMember(p) {
  const name = window
    .prompt(en.value ? "Member name" : "成员姓名", p.name)
    ?.trim();
  if (name && name !== p.name) {
    log(null, "成员更名", p.name + " → " + name, p.email);
    p.name = name;
  }
}
const projectJobs = computed(() =>
  allJobs.value.filter((t) => t.group === selected.value?.group),
);
function archiveProject() {
  if (!internal.value) return;
  const restore = !!selected.value.archived;
  const jobs = projectJobs.value.filter((t) => !!t.archived === restore);
  if (jobs.some((t) => t.pending))
    return toast(
      en.value
        ? "Resolve pending date requests first."
        : "请先处理该项目的改期申请。",
    );
  const prompt = en.value
    ? restore
      ? "Restore archived jobs"
      : "Archive current jobs"
    : restore
      ? "恢复已归档任务"
      : "归档当前任务";
  if (
    !window.confirm(
      prompt + " · " + selected.value.name + " (" + jobs.length + ")?",
    )
  )
    return;
  for (const t of jobs) {
    t.archived = !restore;
    log(t, restore ? "恢复任务" : "归档任务", t.code);
  }
  panel.value = "";
}
function archive(t) {
  if (!internal.value || t.pending) return;
  if (
    !window.confirm(
      t.archived
        ? en.value
          ? "Restore this job?"
          : "恢复此任务？"
        : en.value
          ? "Archive this job? Activity history will be retained."
          : "归档此任务？操作历史将保留。",
    )
  )
    return;
  t.archived = !t.archived;
  log(t, t.archived ? "归档任务" : "恢复任务", t.code);
  panel.value = "";
}
const scope = computed(() => allJobs.value.filter((t) => !t.archived)),
  pending = computed(() => scope.value.filter((t) => t.pending)),
  status = (t) => t.status;
const matches = (t) =>
  [
    t.code,
    t.cat,
    t.actor?.email,
    t.name,
    t.address,
    companies[t.c],
    t.task,
    t.source,
    t.note,
    t.snapshot?.task,
    t.snapshot?.address,
    t.snapshot?.cat,
    t.action,
    t.actor?.name,
    t.diff,
    t.memo,
  ]
    .map((v) => [v, tr(v)].join(" "))
    .join(" ")
    .toLowerCase()
    .includes(q.value.trim().toLowerCase());
const rows = computed(() =>
  (archiveView.value
    ? allJobs.value.filter((t) => t.archived)
    : scope.value
  ).filter(
    (t) =>
      (company.value < 0 || company.value === t.c) &&
      matches(t) &&
      (!cat.value || cat.value === t.cat) &&
      (page.value === 1
        ? t.pending && (!mine.value || t.pending.r !== user.value.r)
        : (filter.value < 0 || filter.value === status(t)) &&
          (list.value ||
            compact.value ||
            (month.value
              ? t.a &&
                t.a <= monthDays.value[41] &&
                t.b >= monthStart.value &&
                t.a.slice(0, 7) <= monthStart.value.slice(0, 7)
              : t.a && t.a <= last.value && t.b >= first.value))),
  ),
);
const auditMatch = (l) =>
  Object.entries(audit.value).every(
    ([k, v]) =>
      !v ||
      (k === "from"
        ? l.time.slice(0, 10) >= v
        : k === "to"
          ? l.time.slice(0, 10) <= v
          : k === "side"
            ? (l.actor.r ? "甲方" : "乙方") === v
            : k === "actor"
              ? l.actor.email === v
              : l[k] === v),
  );
const logs = computed(() =>
  state.value.logs.filter(
    (t) =>
      allowed(t) &&
      auditMatch(t) &&
      (company.value < 0 || t.c === company.value) &&
      matches(t) &&
      (t.id != null || t.actor.email === user.value.email),
  ),
);
function go(n, c = -1) {
  invite.value = "";
  archiveView.value = false;
  cat.value = "";
  audit.value = {};
  only.value = false;
  page.value = n;
  company.value = c;
  filter.value = -1;
  mine.value = false;
  q.value = "";
  pop.value = panel.value = "";
  mobile.value = false;
}
function login(p) {
  if (user.value && user.value.email !== p.email) log(null, "切换退出");
  state.value.session = { name: p.name, email: p.email, r: p.r, login: now() };
  log(null, "登录");
  go(0);
  week.value = 0;
  view(0);
  if (
    p.r &&
    !scope.value.some((t) => t.a && t.a <= last.value && t.b >= first.value)
  )
    view(2);
  auth.value = { r: 1 };
  error.value = "";
}
async function submit() {
  const a = auth.value,
    email = a.email.trim().toLowerCase(),
    users = state.value.users;
  let u = users.find((p) => p.email === email);
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(email + a.password),
      ),
    ),
  ).join(".");
  if (register.value) {
    if (u || people.some((p) => p.email === email))
      return (error.value = "邮箱已使用");
    const iv = state.value.invites.find(
      (i) => i.code === a.code?.trim() && i.email === email,
    );
    if (!iv) return (error.value = "请使用与邀请匹配的邮箱及邀请码");
    state.value.invites.splice(state.value.invites.indexOf(iv), 1);
    u = { email, name: a.name, r: iv.r, hash };
    users.push(u);
    log(null, "注册", "", "", { ...u, login: now() });
  }
  if (!u || u.disabled || u.hash !== hash)
    return (error.value = "邮箱或密码不匹配");
  login(u);
}
function open(t, mode = "项目详情") {
  selected.value = t;
  panel.value = mode;
  pop.value = "";
  reason.value = "";
  error.value = "";
  inbox.value = null;
  tab.value = 0;
  body.value = "";
  form.value = t
    ? { ...t }
    : {
        cat: trades.value.includes(cat.value)
          ? cat.value
          : trades.value[0] || "",
        name: "",
        address: "",
        task: (cat.value || trades.value[0]) === "Gyprock" ? "石膏板安装" : "",
        c: company.value >= 0 ? company.value : -1,
        a: first.value,
        b: last.value,
        status: 1,
        note: "",
      };
}
const fields = {
  cat: "业务类别",
  name: "项目名称",
  address: "施工地址",
  task: "施工任务",
  status: "施工状态",
  note: "施工备注",
};
function save() {
  if (selected.value?.archived) return;
  const f = form.value,
    t = selected.value;
  if (!f.name.trim() || !f.address.trim() || !f.task.trim())
    return (error.value = "请填写项目、地址和任务");
  if (t && panel.value === "调整排期" && (!reason.value.trim() || terminal(t)))
    return (error.value = "请填写原因并核对施工状态");
  if (t && t.pending && f.status !== t.status && terminal(f))
    return (error.value = "请先处理改期提案，再完工或取消");
  if (!t && !clients.value.some((c) => c.id === f.c))
    return (error.value = "请匹配客户公司");
  if ((!t || t.cat !== f.cat) && !trades.value.includes(f.cat))
    return (error.value = "请选择可用工种");

  if (!t && f.status === 2) f.a = f.b = "";
  if (!t && inbox.value && duplicate(inbox.value))
    return (error.value = "工单重复");
  if (f.b < f.a) return (error.value = "预计完工不能早于开工");
  if (!t) {
    const id = Date.now(),
      item = {
        ...f,
        id,
        code: f.code || "BS-" + id,
        group: f.group ?? id,
        base: f.a ? { a: f.a, b: f.b } : null,
        rev: 0,
        source: inbox.value ? "邮件解析 · " + f.code : "手动录入",
      };
    if (inbox.value) inbox.value.done = true;
    state.value.tasks.push(item);
    log(
      item,
      inbox.value ? "导入施工任务" : f.group != null ? "新增任务" : "新增项目",
      period(item),
      item.address + " · " + item.task,
    );
    go(0);
    view(2);
    week.value = f.a ? Math.floor(delta(f.a, monday) / 7) : 0;
  } else if (panel.value === "调整排期") {
    if (t.pending || (f.a === t.a && f.b === t.b))
      return (error.value = "请修改开工或完工日期");
    t.result = "";
    t.pending = {
      a: f.a,
      b: f.b,
      r: user.value.r,
      name: user.value.name,
      reason: reason.value,
    };
    log(t, "提出改期", period(t) + " → " + period(f), reason.value);
  } else {
    let changes = [];
    for (let k in fields)
      if (t[k] !== f[k]) {
        const value = (v) => (k === "status" ? statuses[v] : v || "空");
        changes.push(fields[k] + "：" + value(t[k]) + " → " + value(f[k]));
        t[k] = f[k];
      }
    if (!changes.length) return (error.value = "未修改任何信息");
    for (const other of allJobs.value.filter(
      (x) => x.group === t.group && x.id !== t.id,
    )) {
      let diff = ["name", "address"]
        .filter((k) => other[k] !== t[k])
        .map((k) => fields[k] + "：" + other[k] + " → " + t[k])
        .join("；");
      if (diff) {
        other.name = t.name;
        other.address = t.address;
        log(other, "同步项目资料", diff, reason.value);
      }
    }
    log(t, "更新项目信息", changes.join("；"), reason.value);
  }
  toast(panel.value === "调整排期" ? "已提交，等待对方确认" : "已保存");
  panel.value = "";
}
function resolve(t, yes) {
  if (!t.pending || (yes && (terminal(t) || t.pending.r === user.value.r)))
    return toast("请核对当前提案");
  const p = t.pending,
    diff = period(t) + " → " + period(p);
  if (yes) {
    t.a = p.a;
    t.b = p.b;
    t.rev++;
    if (!t.base) {
      t.base = { a: t.a, b: t.b };
      t.status = 1;
    }
  }
  t.result = yes ? "已确认" : p.r === user.value.r ? "已撤回" : "已拒绝";
  t.pending = null;
  log(
    t,
    yes ? "确认改期" : p.r === user.value.r ? "撤回改期" : "拒绝改期",
    yes ? diff : "未生效 · " + diff,
    reason.value || "",
  );
  panel.value = "";
  toast(yes ? "新排期已生效" : "原排期保持不变");
}
function bar(t) {
  const start = Math.max(0, delta(t.a, first.value)),
    end = Math.min(7, 1 + delta(t.b, first.value));
  return {
    left: "calc(" + (start * 100) / 7 + "% + 6px)",
    width: "calc(" + ((end - start) * 100) / 7 + "% - 12px)",
  };
}
const toggle = (s) => (pop.value = pop.value === s ? "" : s);
function logsAll() {
  return state.value.logs.filter(
    (l) => allowed(l) && (l.id != null || l.actor.email === user.value.email),
  );
}
</script>
<template>
  <div
    @click="pop = ''"
    @keydown.esc="
      panel = pop = '';
      mobile = false;
    "
  >
    <template v-if="user">
      <div v-if="mobile" class="shade" @click="mobile = false"></div>
      <aside :class="{ show: mobile }">
        <div class="brand">
          <svg width="34" height="36" viewBox="0 0 36 36">
            <path
              fill="#285fe6"
              d="M1 10L18 1L35 10L18 19ZM1 15L18 24V35L1 26Z"
            />
            <path fill="#77a3ff" d="M35 15L21 23V34L35 26Z" /></svg
          >{{ tr(en ? "BuildSync" : "筑序") }}
          <small v-if="!en">BuildSync</small>
        </div>
        <div class="cap">{{ tr("工作空间") }}</div>
        <button
          v-for="(p, i) in pages.slice(0, internal ? 7 : 4)"
          :class="{ active: page === i }"
          @click="go(i)"
        >
          <component
            :is="
              [
                CalendarDays,
                ArrowLeftRight,
                History,
                Bell,
                Inbox,
                Users,
                Layers,
              ][i]
            "
          />{{ tr(p)
          }}<b v-if="i === 1 && actionable.length" class="count">{{
            tr(actionable.length)
          }}</b
          ><b v-if="i === 3 && unread.length" class="count">{{
            tr(unread.length)
          }}</b>
        </button>
        <hr />
        <div class="cap">
          {{
            internal ? (en ? "Filter by client" : "按客户筛选") : tr("所属公司")
          }}
        </div>
        <template v-for="{ name: c, id: i } in clients"
          ><button
            v-if="internal || user.r === i + 1"
            :class="{ active: company === i }"
            @click="go(0, company === i ? -1 : i)"
          >
            <i
              class="company"
              :style="{ background: ['#6388e1', '#56ac9f', '#9788d4'][i % 3] }"
            ></i
            >{{ tr(c) }}
          </button></template
        >
        <button
          class="mt-auto border-t pt-5! pb-5!"
          @click.stop="toggle('account')"
        >
          <b class="avatar">{{ tr(user.name)[0] }}</b><span
            class="text-left truncate"
            >{{ tr(user.name) }}<small>{{ tr(role(user)) }}</small></span
          ><ChevronsUpDown class="ml-auto" />
        </button>
      </aside>
      <main>
        <header>
          <button class="menuToggle" @click="mobile = true"><Menu /></button
          ><span class="hidden md:flex items-center gap-3"
            ><PanelLeft /> {{ tr("工作空间") }}
            <ChevronRight :size="14" /></span
          >{{ tr(pages[page]) }}
          <button
            type="button"
            class="lang"
            @click="toggleLanguage"
            :aria-label="en ? '切换到中文' : 'Switch to English'"
          >
            {{ en ? "中文" : "English" }}</button><button
            class="role"
            @click.stop="toggle('account')"
          >
            <Building2 />{{ tr(internal ? "乙方 · 内部人员" : "甲方 · 客户")
            }}<ChevronDown :size="14" /></button
          ><button class="relative" :aria-label="tr('消息通知')" @click="go(3)">
            <Bell /><i v-if="unread.length" class="notify"></i>
          </button>
        </header>
        <div
          v-if="pop === 'account'"
          class="dropdown fixed! top-14 right-6"
          @click.stop
        >
          <small>{{
            tr(demo ? "切换演示身份" : user.name + " · " + role(user))
          }}</small><button v-for="p in demo ? people : []" @click="login(p)">
            {{ tr(role(p)) }} · {{ tr(p.name)
            }}<Check v-if="p.email === user.email" />
          </button>
          <hr />
          <button
            @click="
              log(null, '退出登录');
              state.session = null;
              register = false;
              go(0);
            "
          >
            <LogOut />{{ tr("退出并前往登录") }}
          </button>
        </div>
        <section>
          <div class="flex items-center gap-3 mb-6">
            <h1>{{ tr(pages[page]) }}</h1>
            <span v-if="page < 3" class="quantity">{{
              en
                ? page === 2
                  ? logs.length + " record" + (logs.length === 1 ? "" : "s")
                  : rows.length + " job" + (rows.length === 1 ? "" : "s")
                : page === 2
                  ? logs.length + " 条"
                  : rows.length + " 项任务"
            }}</span>
            <button
              v-if="internal && !page"
              class="primary ml-auto"
              @click="open(null, '新增项目')"
            >
              <Plus />{{ tr("新增项目") }}
            </button>
          </div>
          <Directory
            v-if="page === 6 && internal"
            key="trades"
            :trade="true"
            v-model="tradeIndex"
            :db="state"
            :log="log"
            :toast="toast"
            :people="people"
            @open="open"
          />
          <Directory
            v-else-if="page === 5 && internal"
            key="clients"
            v-model="org"
            :db="state"
            :log="log"
            :toast="toast"
            :people="people"
            @open="open"
            v-slot="{ archived }"
          >
            <h3>{{ en ? "Members and invitations" : "成员与邀请" }}</h3>
            <form v-if="!archived" @submit.prevent="send">
              <input
                type="email"
                required
                v-model="invite"
                :placeholder="tr('成员邮箱')"
              /><button class="primary">{{ tr("生成邀请") }}</button>
            </form>
            <small v-if="!archived">{{
              tr("模拟邀请 · 退出后使用对应邮箱和一次性邀请码注册。")
            }}</small>
            <div
              class="item"
              v-for="p in state.invites.filter((p) => p.r === org + 1)"
            >
              <span>{{ p.email }}</span>
              <b>{{ tr("邀请码") }} {{ tr(p.code) }}</b
              ><button
                class="btn"
                @click="
                  state.invites.splice(state.invites.indexOf(p), 1);
                  log(null, '撤销邀请', p.email);
                "
              >
                {{ tr("撤销邀请") }}
              </button>
            </div>
            <div
              class="item"
              v-for="p in [...people, ...state.users].filter(
                (p) => p.r === org + 1,
              )"
            >
              <span
                >{{ tr(p.name) }} · {{ p.email
                }}<button v-if="p.hash" @click="renameMember(p)">
                  {{ en ? "Edit name" : "修改姓名" }}
                </button></span
              ><button
                v-if="p.hash"
                class="btn"
                @click="
                  p.disabled = !p.disabled;
                  log(null, p.disabled ? '停用成员' : '启用成员', p.email);
                "
              >
                {{ tr(p.disabled ? "启用" : "停用") }}</button
              ><small v-else>{{ tr("演示成员") }}</small>
            </div>
          </Directory>
          <article v-else-if="page === 4" class="imports">
            <div class="item">
              <strong>{{ tr("邮件解析队列") }}</strong><small>{{
                tr("模拟数据 · 按工单号去重")
              }}</small>
            </div>
            <div class="columns gridHead" aria-hidden="true">
              <span>{{
                en ? "Project / Work order" : "项目 / 工单"
              }}</span><span>{{ en ? "Site / Dates" : "地址 / 排期" }}</span
              ><span>{{ en ? "Import status" : "导入状态" }}</span
              ><span>{{ en ? "Action" : "操作" }}</span>
            </div>
            <div v-for="m in state.mail" class="item columns">
              <div>
                {{ tr(m.name)
                }}<small
                  >{{ tr(m.code) }} · {{ tr(companies[m.c] || "客户未匹配") }} ·
                  {{ tr(m.cat) }}</small
                >
              </div>
              <div>
                {{ tr(m.address || "地址缺失")
                }}<small>{{ tr(period(m)) }}</small>
              </div>
              <span>{{
                tr(
                  m.done
                    ? "已导入"
                    : duplicate(m)
                      ? "重复工单"
                      : !m.address || m.c < 0
                        ? "信息不完整"
                        : "待核对",
                )
              }}</span><button class="btn" @click="prepare(m)">
                {{ tr(duplicate(m) ? "查看项目" : "核对导入") }}
              </button>
            </div>
          </article>
          <article v-else-if="page === 3">
            <div v-if="soon.length && !only" class="item">
              <b>{{ tr("未来 3 天开工") }}</b>
              <div class="tools mb-0!">
                <button class="btn" v-for="t in soon" @click="open(t)">
                  {{ tr(md(t.a)) }} · {{ tr(t.name) }}
                </button>
              </div>
            </div>
            <div class="item">
              <button @click="only = !only">
                {{ tr(only ? "显示全部" : "只看未读") }} ·
                {{ tr(unread.length) }}</button
              ><button class="btn" @click="notices.forEach(read)">
                {{ tr("全部已读") }}
              </button>
            </div>
            <button
              class="log notice"
              v-for="l in only ? unread : notices"
              @click="jump(l)"
            >
              <i
                :style="{
                  visibility: l.read.includes(user.email)
                    ? 'hidden'
                    : 'visible',
                }"
                class="s0"
              />
              <div>
                {{ tr(l.name) }} · {{ eventName(l.action)
                }}<small
                  >{{ tr(l.actor.name) }}　{{ memo(l) || tr(l.diff) }}</small
                >
              </div>
              <small class="ml-auto">{{ tr(l.time) }}</small>
            </button>
            <p class="p-6" v-if="!(only ? unread : notices).length">
              {{ tr("暂无消息") }}
            </p>
          </article>
          <template v-else>
            <div v-if="page === 2" class="tools">
              <select
                v-for="(opts, k) in {
                  name: allJobs.map((t) => t.name),
                  actor: logsAll().map((l) => l.actor.email),
                  side: ['甲方', '乙方'],
                  action: logsAll().map((l) => l.action),
                }"
                v-model="audit[k]"
              >
                <option :value="undefined">
                  {{
                    tr(
                      {
                        name: "全部项目",
                        actor: "操作人",
                        side: "甲乙方",
                        action: "操作类型",
                      }[k],
                    )
                  }}
                </option>
                <option v-for="s in [...new Set(opts)]" :value="s">
                  {{ tr(s) }}
                </option>
              </select>
              <input
                :aria-label="tr('起始日')"
                type="date"
                v-model="audit.from"
              />{{ tr("至")
              }}<input
                :aria-label="tr('截止日')"
                type="date"
                v-model="audit.to"
              /><button
                @click="
                  audit = {};
                  q = '';
                "
              >
                {{ tr("重置") }}</button
              ><button class="btn" :disabled="!logs.length" @click="csv(logs)">
                {{ tr("导出 CSV") }}
              </button>
            </div>
            <div class="flex flex-wrap gap-3 items-center mb-5">
              <label class="search"
                ><Search /><input
                  v-model="q"
                  @input="!page && $event.target.value.trim() && view(2)"
                  :placeholder="
                    tr(
                      page === 2
                        ? '搜索项目、操作人或变更内容'
                        : '搜全部日期 · 项目、地址、工单',
                    )
                  "
              /></label>
              <div v-if="!page" class="relative">
                <button class="btn" @click.stop="toggle('filter')">
                  <SlidersHorizontal />{{ tr(statuses[filter] || "筛选")
                  }}<ChevronDown :size="14" />
                </button>
                <div v-if="pop === 'filter'" class="dropdown">
                  <button
                    v-for="(s, i) in ['全部状态', ...statuses]"
                    @click="
                      filter = i - 1;
                      if (i === 3) view(2);
                    "
                  >
                    {{ tr(s) }}<Check v-if="filter === i - 1" />
                  </button>
                </div>
              </div>
              <button v-if="company >= 0" class="btn" @click="company = -1">
                {{ tr(companies[company]) }}<X />
              </button>
              <select v-if="page === 0" class="btn" v-model="cat">
                <option value="">{{ tr("全部业务") }}</option>
                <option v-for="s in state.cats.filter(Boolean)" :value="s">
                  {{ tr(s) }}
                </option>
              </select>
              <div v-if="!page" class="switch ml-auto">
                <button :class="{ on: !list && !month }" @click="view(0)">
                  <ChartNoAxesGantt />{{ tr("时间轴") }}</button
                ><button :class="{ on: month }" @click="view(1)">
                  <CalendarDays />{{ tr("月历") }}</button
                ><button :class="{ on: list }" @click="view(2)">
                  <List />{{ tr("列表") }}
                </button>
              </div>
            </div>
            <button
              v-if="
                !page &&
                internal &&
                (archiveView || allJobs.some((t) => t.archived))
              "
              class="btn mb-4"
              @click="
                archiveView = !archiveView;
                view(2);
                filter = -1;
                q = '';
                company = -1;
                cat = '';
              "
            >
              {{
                archiveView
                  ? en
                    ? "Back to current jobs"
                    : "返回当前任务"
                  : en
                    ? "Archived jobs"
                    : "已归档任务"
              }}
            </button>
            <div class="tools" v-if="page === 1">
              <button
                class="btn"
                :class="{ chosen: !mine }"
                @click="mine = false"
              >
                {{ tr("全部提案") }} {{ tr(pending.length) }}</button
              ><button
                class="btn"
                :class="{ chosen: mine }"
                @click="mine = true"
              >
                {{ tr("待我确认") }} {{ tr(actionable.length) }}
              </button>
            </div>
            <button
              v-if="!page && !list && !compact && backlog.length"
              class="mb-4 text-blue-700"
              @click="
                filter = 2;
                view(2);
              "
            >
              {{ tr("有") }} {{ tr(backlog.length) }}
              {{ tr("项待排期，查看列表 →") }}
            </button>
            <article v-if="page !== 2">
              <div
                v-if="!page && !list"
                class="calendar flex flex-wrap items-center gap-3"
              >
                <strong>{{
                  tr(monthLabel(month ? monthStart : first))
                }}</strong>
                <div class="flex gap-1">
                  <button :aria-label="tr('上一周')" @click="move(-1)">
                    <ChevronLeft /></button
                  ><button :aria-label="tr('下一周')" @click="move(1)">
                    <ChevronRight />
                  </button>
                </div>
                <button
                  @click="
                    week = 0;
                    if (month) view(1);
                  "
                >
                  {{ tr("今天") }}
                </button>
                <div class="legend flex ml-auto gap-5">
                  <span v-for="i in [0, 1, 3]" :class="'s' + i"
                    ><i />{{ tr(statuses[i]) }}</span
                  >
                </div>
              </div>
              <div class="month" v-if="!page && month && !compact">
                <b v-for="i in 7">{{ tr(weekday(i - 1)) }}</b>
                <div v-for="s in monthDays" :class="{ today: s === today }">
                  {{ tr(s.slice(8))
                  }}<template v-if="s.slice(0, 7) === monthStart.slice(0, 7)"
                    ><button
                      v-for="t in rows.filter((t) => t.a <= s && t.b >= s)"
                      :title="tr(t.name) + ' · ' + tr(t.task)"
                      :class="'s' + t.status"
                      @click="open(t)"
                    >
                      {{ tr(t.pending ? "● " : "") }}{{ tr(t.name) }} ·
                      {{ tr(t.task) }}
                    </button></template
                  >
                </div>
              </div>
              <div v-if="!page && !list && !month" class="timeline">
                <div class="line head">
                  <div class="pl-6">{{ tr("项目 / 客户") }}</div>
                  <div class="grid grid-cols-7 h-full">
                    <div
                      v-for="(day, i) in dates"
                      :class="{ today: day === today }"
                      class="date"
                    >
                      {{ tr(weekday(i))
                      }}<b>{{
                        tr(day.slice(8) === "01" ? md(day) : day.slice(8))
                      }}</b>
                    </div>
                  </div>
                  <div>{{ tr("操作") }}</div>
                </div>
                <div v-for="t in rows" class="line">
                  <button
                    class="project"
                    :title="tr(t.name) + ' · ' + tr(t.task)"
                    @click="open(t)"
                  >
                    <Building :i="t.id" /><span class="truncate"
                      >{{ tr(t.name)
                      }}<small v-if="en && t.pending" class="requestLabel">{{
                        tr(wait(t))
                      }}</small
                      ><small
                        >{{ tr(companies[t.c]) }} · {{ tr(t.task) }}</small
                      ></span
                    >
                  </button>
                  <div class="relative h-full grid grid-cols-7">
                    <div
                      v-for="day in dates"
                      class="cell"
                      :class="{ today: day === today }"
                    ></div>
                    <button
                      class="bar"
                      :class="'s' + status(t)"
                      :title="
                        [
                          tr(period(t)),
                          tr(t.name),
                          tr(t.task),
                          tr(statuses[t.status]),
                          tr(wait(t)),
                        ].join(' · ')
                      "
                      :style="bar(t)"
                      @click="open(t)"
                    >
                      <template v-if="en"
                        ><span class="slotDates">{{ range(t) }}</span
                        ><span class="slotState">{{
                          tr(statuses[t.status])
                        }}</span></template
                      ><i v-if="!en" /><span v-if="!en" class="truncate"
                        >{{
                          tr(
                            statuses[t.status] +
                              (t.pending ? " · " + wait(t) : ""),
                          )
                        }}　{{ tr(range(t)) }}</span
                      >
                    </button>
                  </div>
                  <button
                    class="edit"
                    :aria-label="tr(showAction(t))"
                    @click="inspect(t)"
                  >
                    <CalendarClock />
                  </button>
                </div>
              </div>
              <div class="cards" :class="{ hidden: !page && !list }">
                <div
                  v-if="rows.length"
                  class="columns gridHead"
                  aria-hidden="true"
                >
                  <span>{{
                    en ? "Project / Trade" : "项目 / 工种"
                  }}</span><span>{{ en ? "Dates / Site" : "排期 / 地址" }}</span
                  ><span>{{ en ? "Job status" : "施工状态" }}</span
                  ><span>{{ en ? "Action" : "操作" }}</span>
                </div>
                <div v-for="t in rows" class="item columns" @click="open(t)">
                  <button class="project">
                    <Building :i="t.id" /><span
                      >{{ tr(t.name)
                      }}<small
                        >{{ tr(companies[t.c]) }} · {{ tr(t.cat) }} ·
                        {{ tr(t.task) }}</small
                      ></span
                    >
                  </button>
                  <div>
                    {{ tr(t.pending ? "原排期 " : "") }}{{ tr(period(t))
                    }}<small>{{ tr(t.address) }}</small>
                  </div>
                  <span :class="'s' + status(t)"
                    ><i />{{ tr(statuses[t.status])
                    }}<small>{{ tr(wait(t)) }}</small></span
                  ><button class="btn" @click.stop="inspect(t)">
                    {{ tr(showAction(t)) }}
                  </button>
                  <div v-if="t.pending" class="w-full text-amber-700">
                    {{ tr("提议") }} {{ tr(period(t.pending)) }} ·
                    {{ tr(t.pending.name) }} ·
                    {{ tr(t.pending.reason) }}
                  </div>
                </div>
              </div>
              <p v-if="!rows.length" class="p-12 text-center">
                {{ tr("暂无匹配项目")
                }}{{
                  tr(
                    !page && !list && !compact
                      ? "，可切换至列表查看全部日期"
                      : "",
                  )
                }}
              </p>
            </article>
            <article
              v-if="page === 2 || (!page && !list && !compact)"
              class="mt-5"
            >
              <div v-if="!page" class="flex p-5 items-center">
                <strong>{{ tr("最近动态") }}</strong><button
                  class="ml-auto text-blue-600"
                  @click="go(2)"
                >
                  {{ tr("全部记录") }} <ArrowRight />
                </button>
              </div>
              <button
                class="log"
                v-for="l in logs.slice(0, page ? undefined : 3)"
                @click="
                  l.id != null &&
                  (open(allJobs.find((t) => t.id === l.id)), (tab = 2))
                "
              >
                <b class="avatar">{{ tr(l.actor.name)[0] }}</b>
                <div class="flex-1">
                  <small v-if="page"
                    >#{{ tr(l.seq) }}　{{ tr(l.code) }}　{{
                      tr(l.snapshot ? "V" + l.snapshot.rev : "")
                    }}</small
                  >{{ tr(l.actor.name) }}　{{ eventName(l.action) }}　<b>{{
                    tr(l.name)
                  }}</b
                  ><small v-if="l.diff"
                    ><span v-for="v in l.diff.split('；')" class="compare"
                      ><span v-for="s in v.split(' → ')">{{
                        tr(s)
                      }}</span></span
                    ></small
                  ><small v-if="page"
                    >{{ tr(role(l.actor)) }} · {{ l.actor.email }}
                    {{ tr("· 登录于") }} {{ tr(l.actor.login) }}<br />{{
                      memo(l)
                    }}</small
                  >
                </div>
                <small>{{ tr(l.time) }}</small>
              </button>
              <p v-if="!logs.length" class="p-8">{{ tr("暂无记录") }}</p>
            </article>
          </template>
        </section>
      </main>
      <div v-if="panel" class="shade overlay" @click.self="panel = ''">
        <form class="drawer" @submit.prevent="panel !== '项目详情' && save()">
          <h2>
            {{ tr(panel)
            }}<button type="button" class="ml-auto" @click="panel = ''">
              <X />
            </button>
          </h2>
          <template v-if="panel === '项目详情'">
            <h1>{{ tr(selected.name) }}</h1>
            <small v-if="selected.archived">{{
              en ? "Archived · Read only" : "已归档 · 只读"
            }}</small>
            <small
              >{{ tr(companies[selected.c]) }} ·
              {{ tr(selected.address) }}</small
            >
            <small
              >{{ tr(selected.code) }} · {{ tr(selected.cat) }} ·
              {{ tr(selected.task) }} · {{ tr(selected.source) }}</small
            >
            <div class="tools mt-4">
              <button
                type="button"
                v-for="(s, i) in ['项目信息', '沟通记录', '操作历史']"
                class="btn"
                :class="{ chosen: tab === i }"
                @click="tab = i"
              >
                {{ tr(s) }}
              </button>
            </div>
            <template v-if="tab === 0"
              ><div class="box">
                {{ tr(statuses[selected.status]) }}　·　{{ tr(wait(selected))
                }}<small
                  >{{ tr("最初约定") }}　{{ tr(period(selected.base)) }}</small
                ><strong>{{ tr("生效") }}　{{ tr(period(selected)) }}</strong
                ><small>{{
                  changeSummary(
                    selected,
                    history.filter(
                      (l) =>
                        l.action === "确认改期" && !l.diff.startsWith("待排期"),
                    ).length,
                    selected.base ? delta(selected.a, selected.base.a) : 0,
                  )
                }}</small>
              </div>
              <p>{{ field("note", selected.note) }}</p>
              <button
                type="button"
                class="btn my-3"
                v-if="internal && !selected.pending"
                @click="archive(selected)"
              >
                {{
                  selected.archived
                    ? en
                      ? "Restore job"
                      : "恢复任务"
                    : en
                      ? "Archive job"
                      : "归档任务"
                }}
              </button>
              <button
                type="button"
                class="btn mb-3"
                v-if="internal && projectJobs.length > 1"
                @click="archiveProject"
              >
                {{
                  selected.archived
                    ? en
                      ? "Restore project"
                      : "恢复项目"
                    : en
                      ? "Archive project"
                      : "归档项目"
                }}
              </button>
              <small
                >{{ tr("最后更新") }} {{ tr(selected.updated) }} AWST</small
              >
              <div v-if="selected.pending" class="box pending">
                {{ tr(wait(selected)) }} · {{ tr(selected.pending.name) }}
                {{ tr("提出")
                }}<strong>{{ tr(period(selected.pending)) }}</strong
                >{{ tr(selected.pending.reason) }}
                <input v-model="reason" :placeholder="tr('处理意见（选填）')" />
                <div class="flex gap-3" v-if="selected.pending.r !== user.r">
                  <button
                    type="button"
                    class="primary"
                    @click="resolve(selected, true)"
                  >
                    {{ tr("确认改期") }}</button><button
                    type="button"
                    class="btn"
                    @click="resolve(selected, false)"
                  >
                    {{ tr("拒绝") }}
                  </button>
                </div>
                <button
                  v-else
                  type="button"
                  class="btn"
                  @click="resolve(selected, false)"
                >
                  {{ tr("撤回提案") }}
                </button>
              </div>
              <div v-if="!selected.archived" class="flex gap-3 my-5">
                <button
                  type="button"
                  v-if="!selected.pending && !terminal(selected)"
                  class="primary"
                  @click="open(selected, '调整排期')"
                >
                  {{ tr("调整排期") }}</button><button
                  type="button"
                  class="btn"
                  @click="open(selected, '编辑信息')"
                >
                  {{ tr("编辑信息") }}
                </button>
              </div>
              <div class="tools">
                <button
                  type="button"
                  class="btn"
                  v-if="internal"
                  @click="sibling(selected)"
                  :disabled="selected.archived"
                >
                  {{ tr("新增同项目任务") }}</button><button
                  type="button"
                  v-for="t in scope.filter(
                    (t) => t.group === selected.group && t.id !== selected.id,
                  )"
                  @click="open(t)"
                >
                  {{ tr(t.task) }} ↗
                </button>
              </div> </template
            ><template v-if="tab === 1">
              <textarea
                :disabled="selected.archived"
                :placeholder="tr('向对方发送项目留言…')"
                v-model="body"
              ></textarea
              ><button
                type="button"
                class="primary"
                @click="post"
                :disabled="selected.archived"
              >
                {{ tr("发送留言") }}</button
              ><small v-if="!history.some((l) => l.action === '项目留言')">{{
                tr("暂无留言")
              }}</small></template
            >
            <button
              v-if="tab === 2"
              class="btn"
              type="button"
              @click="csv(history)"
            >
              {{ tr("导出任务历史") }}
            </button>
            <div
              class="history"
              v-for="l in history.filter(
                (l) => tab === 2 || (tab === 1 && l.action === '项目留言'),
              )"
            >
              #{{ tr(l.seq) }} · V{{ tr(l.snapshot?.rev) }}　{{
                tr(l.actor.name)
              }}
              · {{ eventName(l.action)
              }}<small
                >{{ tr(l.time) }} · {{ tr(role(l.actor)) }}<br />{{
                  l.actor.email
                }}
                {{ tr("· 登录") }} {{ tr(l.actor.login) }}</small
              >
              <p>{{ tr(l.diff) }}</p>
              {{ memo(l) }}
              <details v-if="tab === 2 && l.snapshot">
                <summary>{{ tr("当时的项目资料") }}</summary>
                {{ tr(l.snapshot.name) }} · {{ tr(l.snapshot.address) }} ·
                {{ tr(l.snapshot.cat) }} · {{ tr(l.snapshot.task) }} ·
                {{ tr(statuses[l.snapshot.status]) }} ·
                {{ tr(period(l.snapshot)) }} ·
                {{ field("note", l.snapshot.note) }}
              </details>
            </div>
          </template>
          <template v-else>
            <div v-if="panel === '调整排期'" class="box">
              {{ tr(selected.name)
              }}<strong
                >{{ tr(selected.task) }} · {{ tr(selected.code) }}<br />{{
                  tr("原排期")
                }}
                {{ tr(period(selected)) }}</strong
              >{{
                en && !selected.a
                  ? "The dates will apply once the other party approves."
                  : tr("提交后由对方确认，确认前原排期继续生效。")
              }}
            </div>
            <small v-if="panel === '编辑信息'"
              >{{
                tr(
                  internal
                    ? "项目名称和地址会同步到同项目的所有任务。"
                    : "甲方可修改施工备注，其他资料请留言联系乙方。",
                )
              }}{{
                tr(selected.pending ? "请先处理提案再完工或取消。" : "")
              }}</small
            >
            <template v-if="panel !== '调整排期'">
              <label v-if="!selected && form.group == null"
                >{{ en ? "Client" : tr("客户公司")
                }}<select v-model="form.c">
                  <option :value="-1">{{ tr("选择客户") }}</option>
                  <option v-for="{ name: c, id: i } in clients" :value="i">
                    {{ tr(c) }}
                  </option>
                </select></label
              >
              <label v-for="(title, k) in fields"
                >{{ tr(title)
                }}<select
                  v-if="k === 'cat'"
                  :disabled="!!selected && !internal"
                  v-model="form.cat"
                >
                  <option
                    v-if="!trades.includes(form.cat)"
                    disabled
                    :value="form.cat"
                  >
                    {{
                      selected
                        ? form.cat
                        : en
                          ? "Select an active trade"
                          : "请选择可用工种"
                    }}
                  </option>
                  <option v-for="s in trades" :value="s">
                    {{ tr(s) }}
                  </option></select
                ><select
                  v-else-if="k === 'status'"
                  :disabled="!!selected && !internal"
                  v-model="form.status"
                >
                  <option
                    v-for="i in selected
                      ? selected.a
                        ? [1, 0, 3, 4, 5]
                        : [2]
                      : [1, 2, 0, 3]"
                    :value="i"
                  >
                    {{ tr(statuses[i]) }}
                  </option></select
                ><input
                  v-else
                  :readonly="
                    (!!selected && !internal && k !== 'note') ||
                    (form.group != null &&
                      ['name', 'address'].includes(k) &&
                      !selected)
                  "
                  :value="field(k, form[k])"
                  @input="form[k] = $event.target.value"
                  :required="k !== 'note'"
              /></label>
            </template>
            <template
              v-if="panel !== '编辑信息' && (selected || form.status !== 2)"
              ><label
                >{{ tr("计划开工日期")
                }}<input type="date" required v-model="form.a" /></label
              ><label
                >{{ tr("预计完工日期")
                }}<input type="date" required v-model="form.b" /></label
            ></template>
            <label v-if="selected"
              >{{ tr("变更原因")
              }}<textarea
                v-model.trim="reason"
                :required="panel === '调整排期'"
              ></textarea>
            </label>
            <p class="text-red-600">{{ tr(error) }}</p>
            <button class="primary w-full mt-5">
              {{ tr(panel === "调整排期" ? "提交改期" : "保存") }}
            </button>
          </template>
        </form>
      </div>
    </template>
    <form v-else class="auth" @submit.prevent="submit">
      <button
        type="button"
        class="lang"
        @click="toggleLanguage"
        :aria-label="en ? '切换到中文' : 'Switch to English'"
      >
        {{ en ? "中文" : "English" }}
      </button>
      <h1>
        {{ tr(en ? "BuildSync" : "筑序") }} ·
        {{ tr(register ? "账号注册" : "登录") }}
      </h1>
      <small>{{ tr("本机演示环境，请使用测试邮箱和密码") }}</small>
      <template v-if="register"
        ><label
          >{{ tr("姓名") }}<input v-model.trim="auth.name" required /></label
        ><label
          >{{ tr("客户邀请码")
          }}<input
            v-model.trim="auth.code"
            required
            :placeholder="tr('由乙方在客户管理生成')" /></label
      ></template>
      <label
        >{{ tr("电子邮箱")
        }}<input required type="email" v-model="auth.email" /></label
      ><label
        >{{ tr("密码")
        }}<input required minlength="6" type="password" v-model="auth.password"
      /></label>
      <p class="text-red-600">{{ tr(error) }}</p>
      <button class="primary w-full my-4">
        {{ tr(register ? "注册并登录" : "登录") }}</button><button
        type="button"
        @click="
          register = !register;
          error = '';
        "
      >
        {{ tr(register ? "返回登录" : "注册账号") }}
      </button>
      <hr />
      <button type="button" @click="login(people[0])">
        {{ tr("进入乙方演示") }} <ArrowRight />
      </button>
    </form>
    <div v-if="msg" class="toast">{{ tr(msg) }}</div>
  </div>
</template>
