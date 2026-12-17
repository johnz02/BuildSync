<script setup>
import { computed, ref, watch } from "vue";
import { Search, Plus, ChevronRight, Building2, Layers } from "lucide-vue-next";
import { en, tr } from "./locale.js";
const props = defineProps(["db", "trade", "people", "log", "toast"]);
const emit = defineEmits(["open"]);
const index = defineModel({ type: Number });
const query = ref(""),
  archived = ref(false),
  mode = ref(""),
  value = ref(""),
  error = ref(""),
  before = ref("");
const label = (a, b) => (en.value ? a : b);
const names = computed(() =>
  props.trade ? props.db.cats : props.db.companies,
);
const kind = computed(() => (props.trade ? "trade" : "client"));
const flags = computed(() => props.db.retired?.[kind.value] || {});
const norm = (s) => s.trim().replace(/\s+/g, " ").toLowerCase();
const members = (i) =>
  [...props.people, ...props.db.users, ...props.db.invites].filter(
    (p) => p.r === i + 1 && !props.trade,
  );
const linked = (i, arr) =>
  arr.filter((t) => (props.trade ? t.cat === names.value[i] : t.c === i));
const list = computed(() =>
  names.value
    .map((n, i) => ({
      i,
      n,
      jobs: linked(i, props.db.tasks),
      mail: linked(i, props.db.mail),
      users: members(i),
    }))
    .filter(
      (r) =>
        r.n &&
        !!flags.value[r.i] === archived.value &&
        norm(
          [
            r.n,
            ...r.users.flatMap((p) => [p.email, p.name]),
            ...r.jobs.flatMap((t) => [t.name, tr(t.name), t.code]),
          ].join(" "),
        ).includes(norm(query.value)),
    ),
);
const row = computed(() => list.value.find((x) => x.i === index.value));
watch(
  list,
  (ls) => {
    if (!ls.some((r) => r.i === index.value)) index.value = ls[0]?.i ?? -1;
  },
  { immediate: true },
);
const used = computed(
  () =>
    row.value &&
    (row.value.jobs.length || row.value.users.length || row.value.mail.length),
);
function begin(m) {
  mode.value = m;
  before.value = row.value?.n;
  value.value = m === "edit" ? before.value : "";
  error.value = "";
}
function save() {
  const m = mode.value,
    i = index.value,
    old = before.value,
    db = props.db,
    trade = props.trade;
  if (
    m !== "add" &&
    (!row.value || row.value.n !== old || !!flags.value[i] !== archived.value)
  )
    return begin("");
  let next = value.value.trim().replace(/\s+/g, " ");
  const type = trade ? "工种" : "客户";
  if (m === "add" || m === "edit") {
    if (
      !next ||
      names.value.some(
        (n, k) => n && (m === "add" || k !== i) && norm(n) === norm(next),
      )
    )
      return (error.value = label(
        "Enter a unique name. Check archived entries too.",
        "名称不能为空或重复，请同时检查归档记录。",
      ));
    if (m === "add") {
      names.value.push(next);
      archived.value = false;
      query.value = "";
      index.value = names.value.length - 1;
      props.log(null, "新增" + type, next);
    } else if (old !== next) {
      for (const l of db.logs)
        if (!l.actor.company && l.actor.r)
          l.actor.company = db.companies[l.actor.r - 1];
      const { jobs, mail } = row.value;
      names.value[i] = next;
      if (trade) for (const t of [...jobs, ...mail]) t.cat = next;
      for (const t of jobs) props.log(t, type + "更名", old + " → " + next);
      props.log(null, type + "更名", old + " → " + next);
      query.value = "";
    }
  } else {
    db.retired ??= { trade: {}, client: {} };
    if (m === "restore") delete db.retired[kind.value][i];
    else if (used.value) db.retired[kind.value][i] = true;
    else names.value[i] = null;
    props.log(
      null,
      (m === "restore" ? "恢复" : names.value[i] ? "归档" : "删除") + type,
      old,
    );
    if (m === "restore") {
      archived.value = false;
      query.value = "";
      index.value = i;
    }
  }
  begin("");
  props.toast("已保存");
}
</script>
<template>
  <div class="directory">
    <div class="tools">
      <label class="search"
        ><Search /><input
          type="search"
          v-model="query"
          :placeholder="
            trade
              ? label('Trade, project or order', '工种、项目或工单')
              : label('Client, member or project', '客户、成员或项目')
          "
      /></label>
      <div class="switch">
        <button :class="{ on: !archived }" @click="archived = false">
          {{ label("Active", "使用中") }}</button
        ><button :class="{ on: archived }" @click="archived = true">
          {{ label("Archived", "已归档") }}
        </button>
      </div>
      <button class="primary ml-auto" @click="begin('add')">
        <Plus />{{
          trade
            ? label("Add trade", "新增工种")
            : label("Add client", "新增客户")
        }}
      </button>
    </div>
    <div class="master">
      <article class="directoryList">
        <button
          v-for="r in list"
          :key="r.i"
          :class="{ active: r.i === index }"
          @click="index = r.i"
        >
          <component :is="trade ? Layers : Building2" /><span
            >{{ r.n
            }}<small
              >{{ label("Jobs", "任务") }} · {{ r.jobs.length }}</small
            ></span
          ><ChevronRight class="ml-auto" />
        </button>
        <p v-if="!list.length" class="p-5">
          {{ label("No matching entries", "暂无匹配记录") }}
        </p>
      </article>
      <article class="manage" v-if="row">
        <div class="tools">
          <strong class="mr-auto">{{ row.n }}</strong
          ><template v-if="!archived"
            ><button class="btn" @click="begin('edit')">
              {{ label("Edit", "编辑") }}</button
            ><button class="btn" @click="begin('remove')">
              {{ used ? label("Archive", "归档") : label("Delete", "删除") }}
            </button></template
          ><button v-else class="btn" @click="begin('restore')">
            {{ label("Restore", "恢复") }}
          </button>
        </div>
        <small
          >{{ label("Linked jobs", "关联任务") }} · {{ row.jobs.length }}　{{
            label("Email imports", "邮件工单")
          }}
          · {{ row.mail.length }}</small
        >
        <slot v-if="!trade" :archived="archived" />
        <h3>{{ label("Linked jobs", "关联任务") }}</h3>
        <button class="jobLink" v-for="t in row.jobs" @click="emit('open', t)">
          <span
            >{{ tr(t.name)
            }}<small>{{ t.code }} · {{ tr(t.task) }} · {{ t.cat }}</small></span
          ><ChevronRight class="ml-auto" />
        </button>
        <small v-if="!row.jobs.length">{{
          label("No linked jobs", "暂无关联任务")
        }}</small>
      </article>
    </div>
    <Teleport to="body"
      ><div v-if="mode" class="shade overlay" @click.self="begin('')">
        <form
          class="auth"
          role="dialog"
          @submit.prevent="save"
          @keydown.esc="begin('')"
        >
          <h2>
            {{ trade ? label("Trade", "工种") : label("Client", "客户") }} ·
            {{
              mode === "add"
                ? label("Add", "新增")
                : mode === "edit"
                  ? label("Edit", "编辑")
                  : mode === "restore"
                    ? label("Restore", "恢复")
                    : used
                      ? label("Archive", "归档")
                      : label("Delete", "删除")
            }}
          </h2>
          <label v-if="['edit', 'add'].includes(mode)"
            >{{ label("Name", "名称")
            }}<input required autofocus maxlength="100" v-model="value"
          /></label>
          <template v-else
            ><strong>{{ before }}</strong>
            <p class="my-4">
              {{
                mode === "restore"
                  ? label(
                      "Make available for new jobs again?",
                      "恢复后可用于新增任务。",
                    )
                  : used
                    ? label(
                        "Hide from new jobs and invitations? Existing jobs, access and history are retained.",
                        "从新任务和邀请选项中隐藏，现有任务、访问权限和历史记录保留。",
                      )
                    : label(
                        "Delete this unused entry permanently?",
                        "确认永久删除这条未使用的记录？",
                      )
              }}
            </p></template
          >
          <p v-if="mode === 'edit'">
            {{
              label(
                "Linked jobs and imports will be updated. Historical records are retained.",
                "关联任务与工单同步更新，历史记录保留原值。",
              )
            }}
          </p>
          <p class="text-red-600">{{ error }}</p>
          <div class="tools mt-5">
            <button class="btn" type="button" @click="begin('')">
              {{ label("Cancel", "取消") }}</button
            ><button class="primary ml-auto">
              {{ label("Confirm", "确认") }}
            </button>
          </div>
        </form>
      </div></Teleport
    >
  </div>
</template>
<style scoped>
.directory .switch {
  display: flex;
}
.directory .search input {
  border: none;
  background: transparent;
  padding: 0;
}
.directory .switch .on {
  background: white;
  color: #2456c5;
  font-weight: 600;
}
.directoryList .active {
  box-shadow: inset 3px 0 #295fe5;
}
.master {
  display: grid;
  grid-template-columns: minmax(210px, 28%) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
.directoryList {
  max-height: 65vh;
  overflow: auto;
}
.directoryList button,
.jobLink {
  width: 100%;
  justify-content: flex-start;
  text-align: left;
  padding: 15px;
  gap: 12px;
  border-bottom: 1px solid var(--border);
}
strong,
span,
.auth {
  overflow-wrap: anywhere;
  min-width: 0;
}
.auth {
  max-height: 85vh;
  overflow: auto;
  margin: 6vh auto;
}
@media (max-width: 1050px) {
  .master {
    grid-template-columns: 100%;
  }
  .directoryList {
    max-height: 190px;
  }
  .directoryList button {
    padding: 9px 14px;
  }
  .manage {
    padding: 16px;
  }
}
</style>
