<script setup>
import { computed, ref } from "vue";
import { en } from "./locale.js";
const L = (a, b) => (en.value ? a : b);
const p = defineProps([
  "jobs",
  "who",
  "stages",
  "money",
  "date",
  "stamp",
  "actor",
  "audit",
  "area",
]);
const rates = [4, 6, 3, 1.5, 2];
const query = ref(""),
  filter = ref("all"),
  confirm = ref(null),
  inputs = ref({});
const states = computed(() => [
  L("Awaiting area", "待补面积"),
  L("For review", "待审核"),
  L("Approved", "待付款"),
  L("Paid", "已付款"),
]);
function cents(area, rate) {
  if (
    !(area > 0 && area <= 1e7 && rate > 0 && rate <= 10000) ||
    !/^\d+(\.\d{1,2})?$/.test(String(rate))
  )
    return 0;
  const [whole, frac = ""] = String(area).split(".");
  if (!/^\d+$/.test(whole + frac)) return 0;
  const scale = 10n ** BigInt(frac.length);
  return Number(
    (BigInt(whole + frac) * BigInt(Math.round(rate * 100)) + scale / 2n) /
      scale,
  );
}
const rows = computed(() =>
  p.jobs
    .filter(
      (j) =>
        j.accepted &&
        !j.archived &&
        j.times.length === 5 &&
        j.times.every((t) => t.done),
    )
    .flatMap((j) => {
      const ids = j.times.map((t, i) => t.worker ?? j.crew[i]);
      return [...new Set(ids)].map((id) => {
        const key = j.id + "-" + id,
          s = j.pay?.[id];
        const lines =
          s?.lines ||
          ids.flatMap((v, i) => {
            if (v !== id) return [];
            const rate = j.labour?.[i] ?? rates[i];
            return [{ i, rate, sum: cents(j.area, rate) }];
          });
        return {
          key,
          j,
          id,
          name: s?.name || p.who(id),
          s,
          lines,
          total:
            s?.total ??
            (lines.every((x) => x.sum)
              ? lines.reduce((n, x) => n + x.sum, 0)
              : 0),
          status: s?.paid ? 3 : s ? 2 : j.area ? 1 : 0,
        };
      });
    }),
);
const matched = computed(() =>
  rows.value.filter((r) =>
    [r.name, r.j.name, r.j.id, r.j.order]
      .join(" ")
      .toLowerCase()
      .includes(query.value.trim().toLowerCase()),
  ),
);
const shown = computed(() =>
  matched.value.filter(
    (r) => filter.value === "all" || filter.value === r.status,
  ),
);
function change(r, x, e) {
  if (r.s) return;
  const v = e.target.value.trim();
  (r.j.labour ??= {})[x.i] = v;
  p.audit(
    "wageRate",
    [r.key, r.name, "#" + (x.i + 1), x.rate + " → " + v].join(" · "),
  );
}
const token = (r) =>
  JSON.stringify([r.key, r.name, r.status, r.lines, r.j.area, r.s]);
function action(r) {
  if (!r.total || ![1, 2].includes(r.status) || !r.name) return;
  const signature = token(r);
  if (confirm.value !== signature) {
    confirm.value = signature;
    return;
  }
  confirm.value = null;
  const event = { at: p.stamp(), by: p.actor };
  if (r.status === 1) {
    (r.j.pay ??= {})[r.id] = {
      name: r.name,
      lines: r.lines,
      total: r.total,
      area: r.j.area,
      review: event,
    };
  } else r.s.paid = event;
  p.audit(
    r.status === 1 ? "wageApprove" : "wagePaid",
    r.key + " · " + r.name + " · " + p.money(r.total),
  );
}
const cash = (n) => p.money(n / 100);
</script>
<template>
  <section class="wages">
    <p>
      {{
        L(
          "Demo · Gross piecework in AUD. Sample rates per m². Approval locks job area and reviewed rates. No funds are transferred.",
          "模拟计件工资（澳元，扣款前）。每平方米单价为示例，审核后锁定工单面积和已审单价，不会实际转账。",
        )
      }}
    </p>
    <div class="tools">
      <input
        type="search"
        v-model="query"
        :placeholder="L('Job or trader', '工单或施工人员')"
      /><select v-model="filter">
        <option value="all">{{ L("All statuses", "全部状态") }}</option>
        <option v-for="(s, i) in states" :value="i">{{ s }}</option>
      </select>
    </div>
    <div class="totals">
      <div v-for="i in [1, 2, 3]">
        {{ states[i] }} · {{ matched.filter((r) => r.status === i).length
        }}<strong>{{
          cash(
            matched
              .filter((r) => r.status === i)
              .reduce((n, r) => n + r.total, 0),
          )
        }}</strong>
      </div>
    </div>
    <p v-if="!shown.length">
      {{ L("No matching signed-off jobs", "暂无匹配的已验收工单") }}
    </p>
    <article v-for="r in shown" :key="r.key" class="slip">
      <div class="payBar">
        <div>
          <b>{{ r.name }}</b
          ><small
            >{{ r.j.name }} · {{ r.j.order || r.j.id }} · {{ r.key }}</small
          >
        </div>
        <span :class="{ paid: r.status === 3 }">{{ states[r.status] }}</span>
      </div>
      <div v-if="!r.status" class="payBar">
        <input
          type="number"
          v-model="inputs[r.j.id]"
          :placeholder="L('Mock area (m²)', '模拟面积 (m²)')"
        /><button
          class="btn"
          :disabled="!(inputs[r.j.id] > 0 && inputs[r.j.id] <= 1e7)"
          @click="area(r.j, inputs[r.j.id])"
        >
          {{ L("Set job area", "填写工单面积") }}
        </button>
      </div>
      <template v-else>
        <div class="payLine" v-for="x in r.lines" :key="x.i">
          <div>
            {{ stages[x.i] }}<small>{{ date(r.j.times[x.i].done) }}</small>
          </div>
          <label
            >{{ r.s?.area ?? r.j.area }} m² × {{ r.s ? money(Number(x.rate)) : "$" }}
            <input
              v-if="!r.s"
              :aria-label="stages[x.i]"
              type="number"
              min="0.01"
              step="0.01"
              :value="x.rate"
              @change="change(r, x, $event)" /></label
          ><b>{{ x.sum ? cash(x.sum) : "—" }}</b>
        </div>
        <div class="payBar">
          <strong>{{ r.total ? cash(r.total) : "—" }}</strong>
          <small v-if="!r.total">{{
            L(
              "Check rates ($0.01–10,000, up to two decimals) and area. Excluded from totals.",
              "请核对单价（0.01–10000，最多两位小数）及面积，暂未计入合计。",
            )
          }}</small>
          <template v-if="r.status !== 3"
            ><template v-if="confirm === token(r)"
              ><button class="btn" @click="confirm = null">
                {{ L("Cancel", "取消") }}</button
              ><button class="primary" @click="action(r)">
                {{
                  r.s
                    ? L("Confirm paid · demo", "确认已付款 · 模拟")
                    : L("Confirm approval", "确认审核")
                }}
              </button></template
            >
            <button
              v-else
              class="primary"
              :disabled="!r.total"
              @click="action(r)"
            >
              {{
                r.s
                  ? L("Mark as paid", "标记已付款")
                  : L("Approve pay", "审核工资")
              }}
            </button></template
          >
        </div>
        <small v-if="r.s"
          >{{ L("Approved", "审核") }} · {{ r.s.review.by }} ·
          {{ date(r.s.review.at) }} AWST</small
        >
        <small v-if="r.s?.paid"
          >{{ L("Paid · demo", "已付款 · 模拟") }} · {{ r.s.paid.by }} ·
          {{ date(r.s.paid.at) }} AWST</small
        >
      </template>
    </article>
  </section>
</template>
<style scoped>
.wages {
  font-size: 14px;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.totals {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}
.totals div,
.slip {
  padding: 18px;
  background: white;
  border: 1px solid #dde6f3;
  border-radius: 14px;
}
.totals div {
  color: #52647e;
}
.wages strong {
  display: block;
  color: #142c50;
  font-size: 19px;
}
.slip {
  margin-top: 14px;
}
.payBar,
.payLine {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  padding: 12px 0;
}
.payBar > :first-child,
.payLine div {
  margin-right: auto;
}
.payLine {
  border-top: 1px solid #edf1f6;
}
.payLine input {
  width: 90px;
}
.payLine b {
  min-width: 100px;
  text-align: right;
}
.payBar span {
  color: #2258c0;
  background: #eff5ff;
  border-radius: 8px;
  padding: 6px 10px;
}
.payBar .paid {
  color: #08755c;
  background: #edf9f5;
}
.wages small {
  display: block;
  color: #637590;
}
.wages button:disabled {
  opacity: 0.45;
}
@media (max-width: 650px) {
  .payLine div {
    width: 100%;
  }
  .payLine b {
    margin-left: auto;
  }
  .slip {
    padding: 12px;
  }
  .totals {
    grid-template-columns: 1fr;
  }
  .totals div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px;
  }
}
</style>
