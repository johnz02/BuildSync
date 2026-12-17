<script setup>
import { computed, ref } from "vue";
import { ChevronLeft, ChevronRight, Pencil, Eye } from "lucide-vue-next";
import { en } from "./locale";
import Building from "./Building.vue";
const p = defineProps([
  "rows",
  "today",
  "day",
  "date",
  "worker",
  "visible",
  "open",
  "clientName",
  "status",
  "state",
]);
const L = (a, b) => (en.value ? a : b);
const offset = ref(0);
const dates = computed(() => {
  const start = p.day(
    p.today,
    offset.value * 7 - ((new Date(p.today).getUTCDay() + 6) % 7),
  );
  return Array.from({ length: 7 }, (_, i) => p.day(start, i));
});
const short = (d) => p.date(d).slice(0, 5);
const jobs = computed(() =>
  p.rows.flatMap((j) => {
    const visits = p.worker
      ? j.times.filter((t, i) => p.visible(j, i)).map((t) => t.at.slice(0, 10))
      : [];
    const bars = [];
    dates.value.forEach((d, i) => {
      if (
        p.worker
          ? !visits.includes(d)
          : !(j.start && j.start <= d && d <= j.finish)
      )
        return;
      const last = bars.at(-1);
      if (last && last.end === i) last.end++;
      else bars.push({ start: i, end: i + 1 });
    });
    return bars.length ? [{ j, bars }] : [];
  }),
);
const range = (j, b) =>
  [
    p.worker ? dates.value[b.start] : j.start,
    p.worker ? dates.value[b.end - 1] : j.finish,
  ]
    .map(short)
    .filter((d, i, a) => !i || d !== a[0])
    .join(" – ");
const label = (j) =>
  !p.worker && j.request
    ? L("Pending", "待确认")
    : p.worker
      ? L("Assigned", "已指派")
      : p.status[p.state(j)];
</script>
<template>
  <article class="timelineBoard">
    <div class="navWeek">
      <button
        class="btn"
        :aria-label="L('Previous week', '上一周')"
        @click="offset--"
      >
        <ChevronLeft />
      </button>
      <b>{{ short(dates[0]) }} – {{ date(dates[6]) }}</b>
      <button
        class="btn"
        :aria-label="L('Next week', '下一周')"
        @click="offset++"
      >
        <ChevronRight />
      </button>
      <button class="btn" @click="offset = 0">{{ L("Today", "今天") }}</button>
    </div>
    <div class="wkRow heading">
      <strong>{{ L("Job / Client", "项目 / 客户") }}</strong>
      <div class="track">
        <div v-for="(d, i) in dates" :class="{ now: d === today }">
          {{
            L(
              ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
              ["一", "二", "三", "四", "五", "六", "日"],
            )[i]
          }}<b>{{ d.slice(-2) }}</b>
        </div>
      </div>
      <strong>{{ L("Action", "操作") }}</strong>
    </div>
    <div v-for="{ j, bars } in jobs" :key="j.id" class="wkRow">
      <button class="wkName" @click="open(j)">
        <Building :i="Number(j.id.slice(-2))" /><span
          >{{ j.name
          }}<small
            >{{ worker ? j.id : clientName(j)
            }}<span class="shortInfo" v-if="bars[0].end - bars[0].start < 3">
              · {{ label(j) }} · {{ range(j, bars[0]) }}</span
            ></small
          ></span
        >
      </button>
      <div class="track">
        <div
          v-for="(d, i) in dates"
          :style="{ gridColumn: i + 1 }"
          :class="{ now: d === today }"
        ></div>
        <button
          v-for="b in bars"
          class="wkSlot"
          :class="[
            j.request || j.hold
              ? 's2'
              : j.accepted
                ? 's3'
                : j.stage
                  ? 's1'
                  : 's0',
            { narrow: b.end - b.start < 3 },
          ]"
          :style="{ gridColumn: b.start + 1 + ' / span ' + (b.end - b.start) }"
          :data-days="b.end - b.start"
          :aria-label="j.name + ' · ' + label(j) + ' · ' + range(j, b)"
          :title="j.name + ' · ' + label(j) + ' · ' + range(j, b)"
          @click="open(j)"
        >
          <span>{{ range(j, b) }}</span><b>{{ label(j) }}</b>
        </button>
      </div>
      <button
        class="btn wkAction"
        :aria-label="L('Open job', '查看项目')"
        @click="open(j)"
      >
        <Eye v-if="j.accepted || j.archived || worker" /><Pencil v-else />
      </button>
    </div>
    <p v-if="!jobs.length" class="p-5">
      {{ L("No jobs this week", "本周暂无项目") }}
    </p>
  </article>
</template>
<style scoped>
.timelineBoard {
  font-size: 13px;
}
.navWeek {
  padding: 15px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.wkRow {
  display: grid;
  grid-template-columns: 23% minmax(0, 1fr) 76px;
  align-items: center;
  border-top: 1px solid #e3eaf5;
  min-height: 78px;
}
.heading {
  background: #f7f9fd;
  color: #576b88;
  min-height: 60px;
}
.heading strong {
  text-align: center;
}
.heading strong:first-child {
  text-align: left;
  padding-left: 20px;
}
.track {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  grid-template-rows: 1fr;
  align-self: stretch;
}
.track > div {
  grid-row: 1;
  text-align: center;
  align-content: center;
  border-left: 1px solid #e8eef6;
}
.track > div:last-of-type {
  border-right: 1px solid #e8eef6;
}
.track .now {
  background: #eff5ff;
  color: #235ed8;
}
.track b,
.wkName small {
  display: block;
}
.wkName {
  padding: 12px;
  text-align: left;
  justify-content: flex-start;
  gap: 10px;
  min-width: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.wkName small {
  color: #69809f;
  font-weight: 400;
  margin-top: 3px;
}
.wkSlot {
  grid-row: 1;
  align-self: center;
  z-index: 1;
  margin: 3px;
  background: var(--bg);
  color: var(--txt);
  border-radius: 8px;
  border-left: 3px solid var(--dot);
  min-height: 42px;
  font-size: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  padding: 6px 10px;
  min-width: 0;
  overflow: hidden;
}
.wkSlot span,
.wkSlot b {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wkSlot:hover {
  outline: 1px solid var(--dot);
}
.wkAction {
  justify-self: center;
  padding: 8px;
}
@media (max-width: 850px) {
  .wkRow {
    grid-template-columns: 1fr 48px;
    padding-bottom: 8px;
  }
  .wkName {
    grid-column: 1;
    grid-row: 1;
  }
  .track {
    grid-column: 1/-1;
    grid-row: 2;
    min-height: 50px;
  }
  .wkAction {
    grid-column: 2;
    grid-row: 1;
  }
  .heading strong {
    display: none;
  }
  .heading {
    padding: 0;
    min-height: 0;
  }
  .navWeek {
    padding: 10px;
    gap: 5px;
    justify-content: space-between;
  }
  .navWeek .btn {
    padding: 6px;
  }
  .wkSlot {
    font-size: 11px;
    padding: 4px;
    justify-content: center;
  }
  .wkSlot.narrow span,
  .wkSlot.narrow b {
    display: none;
  }
}
@media (max-width: 850px) {
  .wkSlot.narrow::after {
    content: "";
    background: var(--dot);
    height: 7px;
    width: 7px;
    border-radius: 50%;
  }
}
@media (min-width: 851px) {
  .shortInfo { display: none; }
}
</style>
