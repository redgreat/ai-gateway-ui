<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import { staffApi } from '@/api';
import type { StaffItem } from '@/api';
import type { ApiFail } from '@/utils/request';

const loading = ref(false);
const rows = ref<StaffItem[]>([]);
const total = ref(0);
const query = reactive({ page: 1, size: 20, keyword: '' });

function formatTime(value: string) {
  return value
? new Date(value).toLocaleString('zh-CN', { hour12: false })
: '-';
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
    <el-card>
      <el-alert type="info" :closable="false" style="margin-bottom: 12px"
        title="账号由用户中心（UCS）统一管理。本页展示本地 staff 映射与绑定状态，口令不可在此修改。" />
      <div class="toolbar">
        <el-input v-model="query.keyword" placeholder="姓名 / 工号" clearable style="width: 220px" @change="load" />
        <el-button :icon="Refresh" @click="load">刷新</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" style="margin-top: 12px">
        <el-table-column prop="zr_employee_no" label="工号" width="120" />
        <el-table-column prop="name" label="姓名" width="130" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '在职' : row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="UCS 绑定" min-width="200">
          <template #default="{ row }">
            <span v-if="row.bindings?.length">
              <el-tag v-for="b in row.bindings" :key="b.id" size="small" effect="plain" style="margin-right: 6px">
                {{ b.provider }}: {{ b.external_login }}
              </el-tag>
            </span>
            <span v-else class="dim">未绑定</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.size"
        :total="total"
        layout="total, prev, pager, next"
        style="margin-top: 12px; justify-content: flex-end"
        @current-change="load"
      />
    </el-card>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  gap: 12px;
}
.dim {
  color: #c0c4cc;
  font-size: 12px;
}
</style>
