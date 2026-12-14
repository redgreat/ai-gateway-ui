<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { staffApi } from '@/api';
import type { StaffItem } from '@/api';
import type { ApiFail } from '@/utils/request';

const loading = ref(false);
const rows = ref<StaffItem[]>([]);
const total = ref(0);
const query = reactive({ page: 1, size: 20, keyword: '' });

const columns: PageTableColumn[] = [
  { key: 'zr_employee_no', label: '工号', width: 120 },
  { key: 'name', label: '姓名', width: 130 },
  {
key: 'status',
label: '状态',
width: 90,
align: 'center',
tooltip: false,
},
  {
key: 'bindings',
label: 'UCS 绑定',
minWidth: 200,
tooltip: false,
},
  {
key: 'created_at',
label: '创建时间',
width: 170,
format: 'time',
},
];

function onSearch() {
  query.page = 1;
  load();
}

function onReset() {
  query.keyword = '';
  query.page = 1;
  load();
}

async function load() {
  loading.value = true;
  try {
    const { data } = await staffApi.list(query);
    rows.value = data.items;
    total.value = data.total;
  } catch (error) {
    ElMessage.error((error as ApiFail)?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <el-alert type="info" :closable="false" style="margin-bottom: 12px"
      title="账号由用户中心（UCS）统一管理。本页展示本地 staff 映射与绑定状态，口令不可在此修改。" />

    <PageToolbar title="账号" subtitle="staff 映射与 UCS 绑定">
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.keyword" placeholder="姓名 / 工号" clearable @keyup.enter="onSearch" />
        </QueryBar>
      </template>
    </PageToolbar>

    <PageTable
      v-model:page="query.page"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :total="total"
      :page-size="query.size"
      @page-change="load"
    >
      <template #status="{ row }">
        <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
          {{ row.status === 'ACTIVE' ? '在职' : row.status }}
        </el-tag>
      </template>
      <template #bindings="{ row }">
        <span v-if="row.bindings?.length">
          <el-tag v-for="b in row.bindings" :key="b.id" size="small" effect="plain" style="margin-right: 6px">
            {{ b.provider }}: {{ b.external_login }}
          </el-tag>
        </span>
        <span v-else class="dim">未绑定</span>
      </template>
    </PageTable>
  </div>
</template>

<style scoped>
.dim {
  color: #c0c4cc;
  font-size: 12px;
}
</style>
