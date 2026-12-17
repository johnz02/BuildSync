import { ref, watchEffect } from "vue";
const labels = {
  工种管理: "Trades",
  请选择可用工种: "Select an active trade",
  成员更名: "Member renamed",
  归档任务: "Job archived",
  恢复任务: "Job restored",
  新增客户: "Client added",
  归档客户: "Client archived",
  恢复客户: "Client restored",
  删除客户: "Client deleted",
  客户更名: "Client renamed",
  新增工种: "Trade added",
  归档工种: "Trade archived",
  恢复工种: "Trade restored",
  删除工种: "Trade deleted",
  工种更名: "Trade renamed",
  "· 登录于": "· Signed in",
  "· 登录": "· Signed in",
  施工排期: "Schedule",
  变更确认: "Date changes",
  操作记录: "Activity log",
  消息中心: "Notifications",
  任务导入: "Import work orders",
  客户管理: "Clients",
  施工中: "In progress",
  已排期: "Scheduled",
  待排期: "Unscheduled",
  已完工: "Completed",
  已暂停: "On hold",
  已取消: "Cancelled",
  工作空间: "Workspace",
  客户公司: "Clients",
  所属公司: "My company",
  "乙方 · 内部人员": "Contractor",
  "甲方 · 客户": "Client",
  消息通知: "Notifications",
  切换演示身份: "Switch demo profile",
  退出并前往登录: "Sign out",
  新增项目: "New project",
  客户与成员: "Client access",
  客户公司名称: "Company name",
  创建公司: "Add company",
  成员邮箱: "Member email",
  生成邀请: "Create invitation",
  "模拟邀请 · 退出后使用对应邮箱和一次性邀请码注册。":
    "Demo invitation · Sign out and register with the invited email and one-time code.",
  邀请码: "Invitation code",
  撤销邀请: "Revoke invitation",
  启用: "Enable",
  停用: "Disable",
  演示成员: "Demo member",
  业务类别: "Trade",
  新增业务类别: "New trade",
  添加类别: "Add trade",
  邮件解析队列: "Email imports",
  "模拟数据 · 按工单号去重":
    "Demo data · Duplicates identified by work order number",
  客户未匹配: "Unmatched client",
  地址缺失: "Missing address",
  已导入: "Imported",
  重复工单: "Duplicate",
  信息不完整: "Incomplete",
  待核对: "Awaiting review",
  查看项目: "View project",
  核对导入: "Review import",
  "未来 3 天开工": "Starting today or in the next 3 days",
  显示全部: "Show all",
  只看未读: "Unread only",
  全部已读: "Mark all as read",
  暂无消息: "No notifications",
  全部项目: "All projects",
  操作人: "User",
  甲乙方: "All roles",
  甲方: "Client",
  乙方: "Contractor",
  操作类型: "All actions",
  起始日: "From",
  截止日: "To",
  至: "to",
  重置: "Reset",
  "导出 CSV": "Export CSV",
  "搜索项目、操作人或变更内容": "Project, user or change",
  "搜全部日期 · 项目、地址、工单": "Project, site or work order",
  筛选: "Filter",
  全部状态: "All statuses",
  全部业务: "All trades",
  时间轴: "Timeline",
  月历: "Month",
  列表: "List",
  全部提案: "All requests",
  待我确认: "For my review",
  有: "Unscheduled jobs",
  "项待排期，查看列表 →": "View list →",
  上一周: "Previous period",
  下一周: "Next period",
  今天: "Today",
  "项目 / 客户": "Project / Client",
  操作: "Action",
  原排期: "Current dates",
  提议: "Proposed",
  暂无匹配项目: "No matching projects",
  "，可切换至列表查看全部日期": ". Switch to List to see all dates.",
  最近动态: "Recent activity",
  全部记录: "View all",
  登录于: "Signed in",
  暂无记录: "No activity",
  项目详情: "Project details",
  项目信息: "Details",
  沟通记录: "Messages",
  操作历史: "History",
  最初约定: "Original dates",
  生效: "Current dates",
  生效版本: "Version",
  已改期: "Changes",
  次: "changes",
  开工偏移: "Start shift",
  天: "days",
  最后更新: "Last updated",
  提出: "requested a change",
  "处理意见（选填）": "Comment (optional)",
  确认改期: "Approve change",
  拒绝: "Decline",
  撤回提案: "Withdraw request",
  调整排期: "Change dates",
  编辑信息: "Edit details",
  新增同项目任务: "Add job to project",
  "向对方发送项目留言…": "Write a message…",
  发送留言: "Send message",
  暂无留言: "No messages yet",
  导出任务历史: "Export job history",
  登录: "Sign in",
  当时的项目资料: "Project details at the time",
  "提交后由对方确认，确认前原排期继续生效。":
    "The current dates apply until the other party approves this request.",
  "项目名称和地址会同步到同项目的所有任务。":
    "The project name and address apply to all jobs on this project.",
  "甲方可修改施工备注，其他资料请留言联系乙方。":
    "Clients can edit site notes. Message the contractor for other changes.",
  "请先处理提案再完工或取消。":
    "Resolve the request before completing or cancelling the job.",
  选择客户: "Select a client",
  计划开工日期: "Scheduled start date",
  预计完工日期: "Estimated completion date",
  变更原因: "Reason for change",
  提交改期: "Submit request",
  保存: "Save",
  账号注册: "Create account",
  "本机演示环境，请使用测试邮箱和密码":
    "Local demo · Use a test email and password.",
  姓名: "Full name",
  客户邀请码: "Invitation code",
  由乙方在客户管理生成: "Provided by the contractor",
  电子邮箱: "Email",
  密码: "Password",
  注册并登录: "Register and sign in",
  返回登录: "Back to sign in",
  注册账号: "Create account",
  进入乙方演示: "Open contractor demo",
  陈昊: "Hao Chen",
  林悦: "Yue Lin",
  周宁: "Ning Zhou",
  张敏: "Min Zhang",
  河畔公寓: "Riverside Apartments",
  西岸联排别墅: "West End Townhouses",
  湖景住宅: "Lakeside Homes",
  中央商务中心: "Central Business Centre",
  松林独栋住宅: "Pine Grove House",
  北岸花园: "North Shore Gardens",
  海湾公寓: "Bayview Apartments",
  绿洲住宅: "Oasis Homes",
  滨海别墅: "Coastal House",
  南城公寓: "South Perth Apartments",
  东区住宅: "Eastside Homes",
  "A 栋": "Building A",
  "B 栋": "Building B",
  二期: "Stage 2",
  一期: "Stage 1",
  石膏板安装: "Plasterboard installation",
  天花吊顶: "Ceiling lining",
  隔墙施工: "Partition wall installation",
  "进场前请联系现场负责人，确认材料已到位。":
    "Contact the site supervisor before arrival to confirm materials are on site.",
  邮件解析: "Email import",
  请核实施工安排: "Please check the work schedule",
  待乙方确认: "Awaiting contractor",
  待甲方确认: "Awaiting client",
  无待办: "No pending requests",
  项目留言: "Message",
  留言已发送: "Message sent",
  请输入新的公司名称: "Enter a new company name",
  账号已存在或已邀请: "Account exists or invitation already sent",
  邀请成员: "Invite member",
  模拟邀请已生成: "Invitation code created",
  新增任务: "New job",
  序号: "ID",
  "操作时间 AWST": "Time (AWST)",
  登录时间: "Sign-in time",
  账号: "Account",
  身份: "Role",
  项目: "Project",
  工单: "Work order",
  动作: "Action",
  修改明细: "Changes",
  备注: "Notes",
  事件后快照: "Snapshot",
  本次更改未能保存到本机: "Unable to save changes on this device",
  筑序工程: "BuildSync",
  账户: "Account",
  导入施工任务: "Import job",
  "现场交接延后一天，请顺延进场。":
    "Site handover has been delayed. Please start one day later.",
  "材料到货时间调整。": "Material delivery rescheduled.",
  登录演示账户: "Demo sign-in",
  账号已停用: "Account disabled",
  "对方已更新此任务，请核对最新内容":
    "Job updated by the other party. Check the latest details.",
  查看提案: "Review",
  查看详情: "Details",
  安排日期: "Set dates",
  切换退出: "Switch profile",
  邮箱已使用: "Email already in use",
  请使用与邀请匹配的邮箱及邀请码:
    "Enter the invited email and matching invitation code",
  注册: "Register",
  邮箱或密码不匹配: "Incorrect email or password",
  项目名称: "Project name",
  施工地址: "Site address",
  施工任务: "Job",
  施工状态: "Job status",
  施工备注: "Site notes",
  "请填写项目、地址和任务": "Enter a project, address and job",
  请填写原因并核对施工状态: "Enter a reason and check the job status",
  "请先处理改期提案，再完工或取消":
    "Resolve the request before completing or cancelling the job",
  请匹配客户公司: "Select a client company",
  工单重复: "Duplicate work order",
  预计完工不能早于开工:
    "The completion date must be on or after the start date.",
  手动录入: "Manual entry",
  请修改开工或完工日期: "Change the start or finish date",
  提出改期: "Request date change",
  空: "Empty",
  未修改任何信息: "No changes made",
  同步项目资料: "Sync project details",
  更新项目信息: "Update project",
  "已提交，等待对方确认": "Submitted for approval",
  已保存: "Saved",
  请核对当前提案: "Check the current request",
  已确认: "Approved",
  已撤回: "Withdrawn",
  已拒绝: "Declined",
  撤回改期: "Withdraw change",
  拒绝改期: "Decline change",
  未生效: "Not applied",
  新排期已生效: "New dates confirmed",
  原排期保持不变: "Current dates unchanged",
  退出登录: "Sign out",
  停用成员: "Disable member",
  启用成员: "Enable member",
  筑序: "BuildSync",
  条: "records",
  项任务: "jobs",
  "生效版本 V": "Version V",
  邮件解析模拟: "Demo import",
};
const pref = "buildsync-language";
export const en = ref(
  (localStorage.getItem(pref) || navigator.language)
    .toLowerCase()
    .startsWith("zh") === false,
);
export function toggleLanguage() {
  en.value = !en.value;
  localStorage.setItem(pref, en.value ? "en-AU" : "zh-CN");
}
watchEffect(() => {
  document.documentElement.lang = en.value ? "en-AU" : "zh-CN";
  document.title = en.value
    ? "BuildSync | Construction schedule"
    : "筑序 · 施工协作";
});
export function tr(value) {
  if (!en.value || typeof value !== "string") return value;
  if (Object.hasOwn(labels, value)) return labels[value];
  return value
    .replace(/(\d{4})-(\d\d)-(\d\d)/g, "$3/$2/$1")
    .replace(/邮件解析模拟/g, "Demo import")
    .replace(/(\d) 至 (\d)/g, "$1 to $2")
    .replace(/：/g, ": ")
    .replace(/；/g, " · ")
    .replace(/[^\s·→:#]+(?: [栋])?/g, (w) =>
      Object.hasOwn(labels, w) ? labels[w] : w,
    );
}
export const weekday = (i) =>
  en.value
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]
    : "周" + "一二三四五六日"[i];
export const monthLabel = (s) =>
  new Intl.DateTimeFormat(en.value ? "en-AU" : "zh-CN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(s));

export function memo(l) {
  if (l.action === "项目留言") return l.memo;
  if (["导入施工任务", "新增任务", "新增项目"].includes(l.action))
    return tr(l.memo);
  return l.memo?.startsWith("Gyprock · 邮件解析模拟") ||
    [
      "现场交接延后一天，请顺延进场。",
      "材料到货时间调整。",
      "邮件解析 · 请核实施工安排",
    ].includes(l.memo)
    ? tr(l.memo)
    : l.memo;
}
export function field(k, v) {
  return [
    "石膏板安装",
    "天花吊顶",
    "隔墙施工",
    "进场前请联系现场负责人，确认材料已到位。",
    "邮件解析 · 请核实施工安排",
    "河畔公寓 · A 栋",
    "西岸联排别墅",
    "湖景住宅 · 二期",
    "中央商务中心",
    "松林独栋住宅",
    "北岸花园 · B 栋",
    "海湾公寓 · 一期",
    "绿洲住宅",
    "滨海别墅",
    "南城公寓",
    "东区住宅",
  ].includes(v)
    ? tr(v)
    : v;
}

export function snapshot(job) {
  if (!en.value || !job) return JSON.stringify(job);
  const copy = { ...job };
  for (const key of ["name", "task", "note", "source", "result"])
    copy[key] = tr(job[key]);
  if (job.pending)
    copy.pending = {
      ...job.pending,
      name: tr(job.pending.name),
      reason: tr(job.pending.reason),
    };
  return JSON.stringify(copy);
}
export function changeSummary(job, count, days) {
  if (!en.value)
    return (
      "生效版本 V" +
      job.rev +
      " · 已改期 " +
      count +
      " 次" +
      (job.base ? "　开工偏移 " + days + " 天" : "")
    );
  const change = count + " " + (count === 1 ? "change" : "changes");
  const offset =
    days === 0
      ? "Start date unchanged"
      : Math.abs(days) +
        (Math.abs(days) === 1 ? " day" : " days") +
        (days > 0 ? " later" : " earlier") +
        " than originally scheduled";
  return (
    "Version " + job.rev + " · " + change + (job.base ? " · " + offset : "")
  );
}
export function eventName(action) {
  if (!en.value) return action;
  return (
    {
      提出改期: "Date change requested",
      确认改期: "Dates approved",
      拒绝改期: "Request declined",
      撤回改期: "Request withdrawn",
      项目留言: "Message posted",
      导入施工任务: "Work order imported",
      新增项目: "Project created",
      新增任务: "Job added",
      更新项目信息: "Job details updated",
      同步项目资料: "Project details synced",
      登录: "Signed in",
      退出登录: "Signed out",
      注册: "Account created",
      切换退出: "Switched profile",
      创建公司: "Company added",
      邀请成员: "Invitation created",
      撤销邀请: "Invitation revoked",
      停用成员: "Member disabled",
      启用成员: "Member enabled",
    }[action] || tr(action)
  );
}
