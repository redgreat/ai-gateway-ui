<script setup lang="ts">
// 列表页通用表格：el-table + 分页一体。列配置驱动，插槽按列名定制单元格。
import { useSlots } from 'vue';

export interface PageTableColumn {
  key: string;
  label: string;
  width?: number | string;
  minWidth?: number | string;
  fixed?: boolean | 'left' | 'right';
  align?: 'left' | 'center' | 'right';
  /** false 关闭溢出 tooltip（自定义渲染列建议关） */
  tooltip?: boolean;
  /** 单元格格式化：'time' 本地化时间 */
  format?: 'time' | 'datetime';
}

withDefaults(
  defineProps<{
    columns: PageTableColumn[];
    rows: any[];
    loading?: boolean;
    total?: number;
    page?: number;
    pageSize?: number;
    rowKey?: string;
    emptyText?: string;
    /** 传则显示每页条数切换，如 [20, 50, 100] */
    pageSizes?: number[];
  }>(),
  {
    loading: false,
    total: 0,
    page: 1,
    pageSize: 20,
    rowKey: 'id',
    emptyText: '暂无数据',
  },
);

const emit = defineEmits<{
  'update:page': [value: number];
  'update:pageSize': [value: number];
  pageChange: [];
  rowClick: [row: any];
}>();

const slots = useSlots();

function formatCell(value: any, col: PageTableColumn): string {
  if (value === null || value === undefined || value === '') return '-';
  if (col.format === 'time' || col.format === 'datetime') {
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }
  return String(value);
}

function onPageChange(next: number) {
  emit('update:page', next);
  emit('pageChange');
}

function onSizeChange(next: number) {
  emit('update:pageSize', next);
  emit('update:page', 1);
  emit('pageChange');
}
</script>

<template>
  <div class="page-table-wrapper">
    <el-table
      v-loading="loading"
      :data="rows"
      :row-key="rowKey"
      style="width: 100%"
      :header-cell-style="{ whiteSpace: 'nowrap' }"
      @row-click="(row: any) => emit('rowClick', row)"
    >
      <el-table-column
        v-for="col in columns"
        :key="col.key"
        :prop="col.key"
        :label="col.label"
        :width="col.width"
        :min-width="col.minWidth || 120"
        :fixed="col.fixed"
        :align="col.align || 'left'"
        :show-overflow-tooltip="col.tooltip !== false"
      >
        <template #default="{ row }">
          <slot v-if="slots[col.key]" :name="col.key" :row="row" />
          <span v-else>{{ formatCell(row[col.key], col) }}</span>
        </template>
      </el-table-column>
      <template #empty>
        <slot name="empty">
          <el-empty :description="emptyText" :image-size="72" />
        </slot>
      </template>
    </el-table>
    <div v-if="total > 0" class="page-table-pagination">
      <el-pagination
        :current-page="page"
        :page-size="pageSize"
        :total="total"
        :layout="pageSizes ? 'total, prev, pager, next, sizes' : 'total, prev, pager, next'"
        :page-sizes="pageSizes"
        background
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </div>
  </div>
</template>

<style scoped>
.page-table-wrapper {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
  padding: 14px 16px 10px;
  transition: box-shadow 0.22s ease, border-color 0.22s ease;
}
.page-table-wrapper:hover {
  box-shadow: var(--shadow-lg);
  border-color: color-mix(in srgb, var(--accent) 22%, var(--border-color));
}
.page-table-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  border-top: 1px solid var(--border-light);
  margin-top: 12px;
}
</style>
