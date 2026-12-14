<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);
import { PageToolbar } from '@/components';
import { statsApi } from '@/api';
import type { StatsOverview, StatsTrend } from '@/api';

const overview = ref<StatsOverview | null>(null);
const trend = ref<StatsTrend | null>(null);
const loading = ref(false);
const hours = ref(1);
const chartEl = ref<HTMLElement>();
const chart = shallowRef<echarts.ECharts>();

const RANGE_OPTIONS = [
  { label: '1 小时', value: 1, bucket: 300 },
  { label: '6 小时', value: 6, bucket: 900 },
  { label: '24 小时', value: 24, bucket: 900 },
];

const cards = computed(() => {
  const o = overview.value;
  return [
    {
      title: '请求量',
      value: o
? formatNum(o.total)
: '-',
      sub: `近 ${hours.value} 小时`,
      tone: 'primary',
    },
    {
      title: '成功率',
      value: o?.success_rate != null
? `${(o.success_rate * 100).toFixed(1)}%`
: '-',
      sub: `成功 ${o?.success ?? 0} / 总数 ${o?.total ?? 0}`,
      tone: rateTone(o?.success_rate),
    },
    {
      title: 'Token 消耗',
      value: o
? formatNum(o.total_tokens)
: '-',
      sub: 'prompt + completion',
      tone: 'primary',
    },
    {
      title: '平均延迟',
      value: o?.avg_latency_ms != null
? `${Math.round(o.avg_latency_ms)}ms`
: '-',
      sub: `失败 ${o?.failed ?? 0} · 拒绝 ${o?.rejected ?? 0}`,
      tone: (o?.failed ?? 0) + (o?.rejected ?? 0) > 0
? 'warning'
: 'success',
    },
  ];
});

function rateTone(rate: number | null | undefined): string {
  if (rate == null) return 'primary';
  if (rate >= 0.95) return 'success';
  if (rate >= 0.8) return 'warning';
  return 'danger';
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

async function load() {
  loading.value = true;
  try {
    const opt = RANGE_OPTIONS.find((o) => o.value === hours.value) ?? RANGE_OPTIONS[0];
    const [ov, tr] = await Promise.all([
statsApi.overview(hours.value),
statsApi.trend(hours.value, opt.bucket),
]);
    overview.value = ov.data;
    trend.value = tr.data;
    renderChart();
  } catch {
    // 401/无权限时保持空态，错误封套已由请求层统一提示
  } finally {
    loading.value = false;
  }
}

function renderChart() {
  if (!chartEl.value || !trend.value) return;
  chart.value ??= echarts.init(chartEl.value);
  const items = trend.value.items;
  const x = items.map((i) => {
    const d = new Date(i.bucket);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  chart.value.setOption({
    tooltip: { trigger: 'axis' },
    legend: {
data: ['调用量', '成功', '失败', '拒绝'],
bottom: 0,
},
    grid: {
left: 48,
right: 16,
top: 16,
bottom: 48,
},
    xAxis: { type: 'category', data: x, boundaryGap: false },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
name: '调用量',
type: 'line',
smooth: true,
data: items.map((i) => i.total),
areaStyle: { opacity: 0.08 },
lineStyle: { width: 2 },
},
      {
name: '成功',
type: 'line',
smooth: true,
data: items.map((i) => i.success),
lineStyle: { width: 1.5 },
},
      {
name: '失败',
type: 'line',
smooth: true,
data: items.map((i) => i.failed),
lineStyle: { width: 1.5 },
},
      {
name: '拒绝',
type: 'line',
smooth: true,
data: items.map((i) => i.rejected),
lineStyle: { width: 1.5 },
},
    ],
    color: [
'#3b82f6',
'#22c55e',
'#ef4444',
'#f59e0b',
],
  });
}

let timer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  void load();
  // 30s 自动刷新，大盘口径
  timer = setInterval(() => void load(), 30_000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
  chart.value?.dispose();
});
</script>

<template>
  <div v-loading="loading && !overview">
    <PageToolbar title="概览" subtitle="网关运行核心指标">
      <template #actions>
        <el-radio-group v-model="hours" size="default" @change="load">
          <el-radio-button v-for="opt in RANGE_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</el-radio-button>
        </el-radio-group>
      </template>
    </PageToolbar>

    <el-row :gutter="16">
      <el-col v-for="card in cards" :key="card.title" :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-title">{{ card.title }}</div>
          <div class="stat-value" :class="`tone-${card.tone}`">{{ card.value }}</div>
          <div class="stat-sub">{{ card.sub }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top: 16px" shadow="never">
      <template #header>
        <span>请求趋势</span>
        <span class="chart-hint">每 30 秒自动刷新 · 空桶补零</span>
      </template>
      <div ref="chartEl" class="trend-chart" />
      <el-empty v-if="trend && !trend.items.some((i) => i.total > 0)" description="该时间范围内暂无调用" :image-size="60" class="empty-overlay" />
    </el-card>
  </div>
</template>

<style scoped>
.stat-card {
  border-radius: var(--radius-lg, 10px);
}
.stat-title {
  color: var(--text-muted, #94a3b8);
  font-size: 13px;
}
.stat-value {
  font-size: 28px;
  font-weight: 700;
  margin: 8px 0;
  color: var(--text-primary, #1e293b);
}
.stat-value.tone-success {
  color: #22c55e;
}
.stat-value.tone-warning {
  color: #f59e0b;
}
.stat-value.tone-danger {
  color: #ef4444;
}
.stat-sub {
  color: var(--text-muted, #94a3b8);
  font-size: 12px;
}
.trend-chart {
  height: 320px;
  width: 100%;
}
.chart-hint {
  float: right;
  color: var(--text-muted, #94a3b8);
  font-size: 12px;
  font-weight: normal;
}
.empty-overlay {
  margin-top: -260px;
  position: relative;
  pointer-events: none;
}
</style>
