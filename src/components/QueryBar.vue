<script setup lang="ts">
// 查询栏：查询/重置标准动作 + 自定义筛选项插槽
import { Search } from '@element-plus/icons-vue';

defineProps({
  loading: { type: Boolean, default: false },
});

const emit = defineEmits<{
  search: [];
  reset: [];
}>();
</script>

<template>
  <div class="query-bar">
    <div class="query-items">
      <slot />
    </div>
    <div class="query-actions">
      <el-button type="primary" :loading="loading" @click="emit('search')">
        <el-icon style="margin-right: 4px"><Search /></el-icon>查询
      </el-button>
      <el-button @click="emit('reset')">重置</el-button>
      <slot name="extra" />
    </div>
  </div>
</template>

<style scoped>
.query-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  width: 100%;
}
.query-items {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  flex: 1;
}
.query-items :deep(.el-input),
.query-items :deep(.el-select) {
  width: 200px;
}
.query-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}
</style>
