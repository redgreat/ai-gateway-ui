<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { PageToolbar } from '@/components';
import { logsApi } from '@/api';

const cards = ref([
  { title: '今日请求量', value: '-', sub: '全部系统' },
  { title: '今日成功率', value: '-', sub: 'SUCCESS / 总数' },
  { title: '今日 Token', value: '-', sub: 'prompt + completion' },
  { title: '限流拒绝', value: '-', sub: '今日 429' },
]);

interface AggRow {
  total?: number
  success?: number
  tokens?: number
  rate_limited?: number
}

onMounted(async () => {
  // 最小版：从调用日志接口粗略聚合首页卡片（后续由 worker 聚合表替换）
  try {
    const { data } = await logsApi.list({ page: 1, size: 1 });
    cards.value[0].value = String(data.total ?? 0);
  } catch {
    // 无权限或空库时保持占位
  }
  void (0 as unknown as AggRow);
});
</script>

<template>
  <div>
    <PageToolbar title="概览" subtitle="网关运行核心指标" />
    <el-row :gutter="16">
      <el-col v-for="card in cards" :key="card.title" :span="6">
        <el-card shadow="hover">
          <div class="stat-title">{{ card.title }}</div>
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-sub">{{ card.sub }}</div>
        </el-card>
      </el-col>
    </el-row>
    <el-card style="margin-top: 16px">
      <template #header>分钟级请求趋势</template>
      <el-empty description="概览为最小版占位：请求量 / 成功率统计待 W4 补齐（排期文档口径）" />
    </el-card>
  </div>
</template>

<style scoped>
.stat-title {
  color: var(--text-muted);
  font-size: var(--font-size-label);
}
.stat-value {
  font-size: 28px;
  font-weight: 700;
  margin: 8px 0;
  color: var(--text-primary);
  letter-spacing: -0.5px;
}
.stat-sub {
  color: var(--text-muted);
  font-size: var(--font-size-label);
}
</style>
