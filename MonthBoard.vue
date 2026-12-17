<script setup>
import { ref, computed } from "vue";
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
import { en } from "./locale";
const p = defineProps([
  "rows",
  "today",
  "day",
  "date",
  "worker",
  "visible",
  "stages",
  "who",
  "open",
  "progress",
]);
const L = (a, b) => (en.value ? a : b);
const focus = ref(p.today);
const month = computed(() => focus.value.slice(0, 7));
const first = computed(() => month.value + "-01");
const title = computed(() =>
  new Date(first.value).toLocaleDateString(en.value ? "en-AU" : "zh-CN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }),
);
function move(n) {
  focus.value = p.day(first.value, n < 0 ? -1 : 32).slice(0, 7) + "-01";
}
const grid = computed(() => {
  const offset = (new Date(first.value).getUTCDay() + 6) % 7;
  const start = p.day(first.value, -offset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = p.day(start, i);
    const items = [];
    for (const j of p.rows) {
      if (!p.worker && j.delivery?.startsWith(d))
        items.push({
          j,
          label: L("Delivery", "送料"),
          time: j.delivery,
          tab: 1,
        });
      if (!p.worker && j.start && d >= j.start && d <= j.finish && !j.delivery)
        items.push({ j, label: L("Scheduled", "排期"), tab: 0 });
      j.times.forEach((t, i) => {
        if (!p.visible(j, i)) return;
        if (t.at.startsWith(d))
          items.push({
            j,
            label: p.stages[i],
            time: t.at,
            tab: 1,
            id: j.crew[i],
            done: t.done,
          });
        if (
          t.done &&
          !t.done.startsWith(t.at.slice(0, 10)) &&
          t.done.startsWith(d)
        )
          items.push({
            j,
            label: p.stages[i] + " · " + L("Completed", "实际完成"),
            time: t.done,
            tab: 1,
            id: j.crew[i],
            done: true,
          });
      });
    }
    return {
      d,
      items: items.sort((a, b) => (a.time || "").localeCompare(b.time || "")),
    };
  }).filter((x, i) => i < 35 || p.day(start, 35).startsWith(month.value));
});
const selected = computed(
  () => grid.value.find((x) => x.d === focus.value).items,
);
</script>
<template>
  <article class="monthBoard">
    <div class="monthNav">
      <button
        class="btn"
        :aria-label="L('Previous month', '上个月')"
        @click="move(-1)"
      >
        <ChevronLeft /></button
      ><label class="pick"
        ><b>{{ title }}</b
        ><input
          type="month"
          :aria-label="L('Choose month', '选择月份')"
          min="1900-01"
          max="2100-12"
          :value="month"
          @change="
            (e) => {
              if (e.target.value && e.target.validity.valid)
                focus = e.target.value + '-01';
            }
          " /></label
      ><button
        class="btn"
        :aria-label="L('Next month', '下个月')"
        @click="move(1)"
      >
        <ChevronRight /></button
      ><button class="btn" @click="focus = today">
        {{ L("Today", "今天") }}
      </button>
    </div>
    <div class="weekGrid">
      <span
        v-for="w in L(
          ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          ['一', '二', '三', '四', '五', '六', '日'],
        )"
        >{{ w }}</span
      >
      <button
        v-for="{ d, items } in grid"
        :key="d"
        :aria-label="date(d) + ' · ' + items.length"
        :aria-pressed="focus === d"
        :class="{ outside: !d.startsWith(month), now: d === today }"
        @click="focus = d"
      >
        <b>{{ Number(d.slice(-2)) }}</b><em v-if="items.length">{{
          items.length
        }}</em>
        <div
          v-for="v in items.slice(0, 2)"
          :class="{ finished: v.done, pending: v.j.request }"
          :title="v.j.name + ' · ' + v.label"
        >
          {{ v.done ? "✓ " : "" }}{{ v.j.changes ? "• " : ""
          }}{{ v.time?.slice(11) }} {{ v.label }} · {{ v.j.name }}
        </div>
      </button>
    </div>
    <div class="dayPlan">
      <b>{{ date(focus) }} · {{ L("Day plan", "当日安排") }} · AWST</b>
      <small v-if="!selected.length">{{
        L("No work scheduled", "当天没有安排")
      }}</small>
      <div v-for="v in selected" class="agendaRow">
        <button @click="open(v.j, v.tab)">
          <strong
            >{{ v.time?.slice(11) }} {{ v.label }}
            {{ v.done ? "✓" : "" }}</strong
          >
          · {{ v.j.name
          }}<small
            >{{ v.id ? who(v.id) + " · " : "" }}{{ v.j.site }} ·
            {{ progress(v.j) }}</small
          >
        </button>
        <button
          v-if="!worker && (v.j.changes || v.j.request)"
          class="btn"
          @click="open(v.j, 2)"
        >
          {{ v.j.request ? L("Pending", "待确认") : L("History", "改期记录") }}
        </button>
      </div>
      <template v-if="!worker"
        ><button
          v-for="j in rows.filter((j) => !j.start)"
          class="btn"
          @click="open(j)"
        >
          {{ L("Unscheduled", "未排期") }} · {{ j.name }}
        </button></template
      >
    </div>
  </article>
</template>
<style scoped>
.monthNav,
.agendaRow {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  flex-wrap: wrap;
}
.pick {
  position: relative;
  text-align: center;
}
.pick input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
.pick input::-webkit-calendar-picker-indicator {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
.pick:focus-within {
  outline: 2px solid #4274dc;
}
.monthNav b {
  display: block;
  min-width: 155px;
  text-align: center;
}
.monthNav button:last-child {
  margin-left: auto;
}
.weekGrid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  background: #e3eaf4;
  gap: 1px;
}
.weekGrid span {
  text-align: center;
  padding: 9px 0;
  background: #f5f8fd;
  font-size: 12px;
}
.weekGrid button {
  transition: none;
  display: flex !important;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 0;
  background: white;
  padding: 8px;
  text-align: left;
  min-height: 98px;
  display: block;
  position: relative;
  font-size: 13px;
  align-content: start;
}
.weekGrid .outside {
  color: #8493ab;
  background: #f9fbfd;
}
.weekGrid button:hover,
.weekGrid button[aria-pressed="true"] {
  box-shadow: inset 0 0 0 2px #4274dc;
  background: #f0f6ff;
}
.now b {
  color: #215cdb;
  text-decoration: underline;
}
.weekGrid em {
  position: absolute;
  right: 6px;
  top: 8px;
  color: #225ac7;
  font-size: 11px;
  font-style: normal;
  background: #e4edff;
  padding: 0 5px;
  border-radius: 6px;
}
.weekGrid div {
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: #edf3ff;
  color: #214fa4;
  padding: 3px;
  border-radius: 4px;
  margin-top: 4px;
}
.weekGrid .finished {
  color: #137058;
  background: #edf9f5;
}
.weekGrid .pending {
  background: #fff3de;
  color: #8f5200;
}
.dayPlan {
  padding: 16px;
  font-size: 14px;
}
.dayPlan small {
  display: block;
  color: #65768e;
  margin-top: 5px;
}
.agendaRow {
  padding: 10px 0;
  border-top: 1px solid #edf2fa;
  margin-top: 8px;
}
.agendaRow button:first-child {
  display: block;
  text-align: left;
  flex: 1;
  min-width: 140px;
  overflow-wrap: anywhere;
}
@media (max-width: 760px) {
  .weekGrid button {
    min-height: 56px;
    text-align: center;
    padding: 6px 3px;
  }
  .weekGrid div {
    display: none;
  }
  .weekGrid em {
    position: static;
    display: block;
    float: none;
    width: fit-content;
    margin: 1px auto;
  }
  .monthNav {
    gap: 4px;
    padding: 9px;
  }
  .pick {
    flex: 1;
  }
  .monthNav b {
    min-width: 0;
    flex: 1;
    font-size: 13px;
  }
  .monthNav .btn {
    padding: 6px;
  }
}
</style>
