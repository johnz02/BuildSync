<script setup>
import { computed, ref } from "vue";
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
  "clientName",
]);
const L = (a, b) => (en.value ? a : b);
const focus = ref(p.today);
const dates = computed(() => {
  const start = p.day(
    focus.value,
    -((new Date(focus.value).getUTCDay() + 6) % 7),
  );
  return Array.from({ length: 7 }, (_, i) => p.day(start, i));
});
function slots(j, d) {
  return j.crew.flatMap((id, i) => {
    if (!p.visible(j, i) || !j.start) return [];
    const t = j.times[i];
    if (
      (t ? t.at.slice(0, 10) : p.day(j.start, i)) !== d ||
      (!t && d > j.finish)
    )
      return [];
    return [{ i, id, t }];
  });
}
const groups = computed(() => {
  const active = [],
    other = [];
  for (const j of p.rows) {
    const cells = dates.value.map((d) => ({
      d,
      list: slots(j, d),
      span: !p.worker && !!j.start && j.start <= d && d <= j.finish,
      delivery: !p.worker && j.delivery?.startsWith(d),
    }));
    if (cells.some((c) => c.span || c.list.length || c.delivery))
      active.push({ j, cells });
    else
      other.push({
        j,
        start: p.worker
          ? j.times.find((_, i) => p.visible(j, i))?.at.slice(0, 10)
          : j.start,
      });
  }
  return { active, other };
});
</script>
<template>
  <article class="wk">
    <div class="wkNav">
      <button
        class="btn"
        :aria-label="L('Previous week', '上一周')"
        @click="focus = day(focus, -7)"
      >
        <ChevronLeft />
      </button>
      <b>{{ date(dates[0]).slice(0, 5) }} – {{ date(dates[6]) }}</b>
      <button
        class="btn"
        :aria-label="L('Next week', '下一周')"
        @click="focus = day(focus, 7)"
      >
        <ChevronRight />
      </button>
      <button class="btn" @click="focus = today">
        {{ L("Today", "今天") }}
      </button>
      <small>{{
        L("Default · 5 calendar days per job", "默认工期 · 每个项目 5 个自然日")
      }}</small>
    </div>
    <div class="wkRow wkHeading">
      <strong>{{ L("Job / Progress", "项目 / 进度") }}</strong>
      <div class="wkGrid">
        <span v-for="(d, i) in dates" :class="{ current: d === today }"
          >{{
            L(
              ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
              ["一", "二", "三", "四", "五", "六", "日"],
            )[i]
          }}<b>{{ d.slice(8) }}</b></span
        >
      </div>
    </div>
    <div v-for="{ j, cells } in groups.active" :key="j.id" class="wkRow">
      <div class="wkName">
        <button @click="open(j)">{{ j.name }}</button>
        <small>{{ worker ? j.id : clientName(j) }} · {{ progress(j) }}</small>
        <button
          v-if="!worker"
          class="wkDates"
          @click="open(j, j.changes || j.request ? 2 : 0)"
        >
          <i
            v-if="j.request || j.changes"
            :class="['mark', { amber: j.request }]"
          ></i
          >{{ date(j.start).slice(0, 5) }} – {{ date(j.finish).slice(0, 5) }} ·
          {{ (Date.parse(j.finish) - Date.parse(j.start)) / 86400000 + 1
          }}{{ L("d", "天") }}
        </button>
      </div>
      <div class="wkGrid">
        <div v-for="c in cells" :key="c.d" :class="{ current: c.d === today }">
          <button
            v-if="c.span || c.list.length || c.delivery"
            class="wkSlot"
            :class="{
              past: c.list.length && c.list.every((x) => x.t?.done),
              held: j.hold || j.request,
              left: c.d === j.start || worker || !c.span,
              right: c.d === j.finish || worker || !c.span,
            }"
            @click="open(j, 1)"
            :title="
              date(c.d) +
              ' · ' +
              j.name +
              ' · ' +
              c.list.map((x) => stages[x.i] + ' ' + who(x.id)).join(', ')
            "
          >
            <small v-if="c.delivery"
              >{{ L("Delivery", "送料") }} {{ j.delivery.slice(11) }}</small
            >
            <template v-for="x in c.list"
              ><b
                >{{ x.t?.done ? "✓ " : "" }}{{ x.i + 1
                }}<span> · {{ stages[x.i] }}</span></b
              ><small>{{ x.t?.at.slice(11) || "08:00*" }}</small></template
            >
            <small v-if="!c.list.length && !c.delivery">—</small>
          </button>
        </div>
      </div>
    </div>
    <p v-if="!groups.active.length" class="p-5">
      {{ L("No work this week", "本周暂无安排") }}
    </p>
    <div class="wkFoot">
      <small
        >{{
          L(
            "1 Framing · 2 Fixing · 3 Setting · 4 Corners · 5 Sanding",
            "1 龙骨 · 2 钉板 · 3 抹灰 · 4 护角 · 5 打磨",
          )
        }}　{{ L("* Provisional · AWST", "* 暂定 · 珀斯时间") }}</small
      >
      <details v-if="groups.other.length">
        <summary>
          {{ L("Other weeks / Unscheduled", "其他周 / 未排期") }} ({{
            groups.other.length
          }})
        </summary>
        <button
          v-for="{ j, start } in groups.other"
          class="btn"
          @click="start ? (focus = start) : open(j)"
        >
          {{ j.name }} · {{ start ? date(start) : L("Unscheduled", "未排期") }}
        </button>
      </details>
    </div>
  </article>
</template>
<style scoped>
.wk {
  font-size: 13px;
  overflow-wrap: anywhere;
}
.wkNav,
.wkFoot {
  padding: 16px;
}
.wkNav {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
.wkNav small {
  margin-left: auto;
}
.wkRow {
  display: grid;
  grid-template-columns: 22% minmax(0, 1fr);
  align-items: stretch;
  border-block-end: 1px solid #e5ebf5;
}
.wkHeading {
  background: #f5f8fd;
  color: #526680;
}
.wkHeading strong,
.wkName {
  padding: 14px;
}
.wkGrid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
}
.wkGrid > span,
.wkGrid > div {
  padding: 10px 0;
  box-shadow: inset 1px 0 #e8eef7;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.wkGrid .current {
  background: #edf3ff;
  color: #205bdb;
}
.wkName button {
  text-align: left;
  font-weight: 600;
  display: block;
}
.wkName .wkDates,
.wk small {
  font-size: 12px;
  font-weight: 400;
  display: block;
  color: #647998;
}
.wkName .wkDates {
  color: #2458ac;
}
.wkGrid .wkSlot {
  display: block;
  text-align: left;
  padding: 6px;
  flex: 1;
  background: #e3edff;
  color: #254e9b;
  box-shadow: inset 1px 0 #ffffff85;
  font-size: 12px;
}
.wkSlot b {
  display: block;
}
.wkSlot small {
  color: inherit;
  font-size: 11px;
}
.wkGrid .past {
  background: #dff4ef;
  color: #146456;
}
.wkGrid .held {
  background: #fff1d9;
  color: #895416;
}
.wkGrid .left {
  border-radius: 9px 0 0 9px;
}
.wkGrid .right {
  border-top-right-radius: 9px;
  border-bottom-right-radius: 9px;
}
.wkSlot:hover {
  outline: 2px solid #4274dc;
}
.wkFoot summary {
  cursor: pointer;
  margin: 12px 0;
}
.wkFoot button {
  margin: 3px;
  white-space: normal;
}
@media (max-width: 900px) {
  .wkRow {
    grid-template-columns: 1fr;
  }
  .wkHeading strong,
  .wkSlot b span {
    display: none;
  }
  .wkName {
    padding: 9px 10px 0;
  }
  .wkGrid .wkSlot {
    text-align: center;
    padding: 5px 0;
  }
  .wkNav {
    padding: 10px;
    gap: 5px;
    justify-content: space-between;
  }
  .wkNav .btn {
    padding: 6px;
  }
  .wkNav small {
    margin: 0;
  }
  .wkSlot small {
    font-size: 10px;
  }
  .wkHeading {
    position: sticky;
    top: 0;
    z-index: 1;
  }
}
</style>
