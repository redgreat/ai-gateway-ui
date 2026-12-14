<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { logsApi } from '@/api';
import { useDict } from '@/composables/useDict';
import type { CallLog } from '@/api';
import type { ApiFail } from '@/utils/request';

const statusOptions = useDict('call_status');
const loading = ref(false);
const rows = ref<CallLog[]>([]);
const total = ref(0);
const query = reactive({
page: 1,
size: 20,
system_code: '',
module: '',
user_login: '',
alias: '',
status: '',
});

const detailVisible = ref(false);
const detail = ref<CallLog | null>(null);

function formatTime(value: string) {
  return value
? new Date(value).toLocaleString('zh-CN', { hour12: false })
: '-';
}
const columns: PageTableColumn[] = [
  {
key: 'created_at',
label: '时间',
width: 160,
format: 'time',
},
  { key: 'system_code', label: '系统', width: 100 },
  { key: 'module', label: '模块', width: 130 },
  { key: 'user_login', label: '使用人', width: 100 },
  { key: 'alias', label: '别名', width: 130 },
  { key: 'upstream_model', label: '上游模型', width: 130 },
  {
key: 'status',
label: '状态',
width: 90,
align: 'center',
tooltip: false,
},
  {
key: 'total_tokens',
label: 'Token',
width: 100,
align: 'right',
},
  {
key: 'latency_ms',
label: '延迟',
width: 90,
align: 'right',
tooltip: false,
},
  {
key: 'is_stream',
label: '流式',
width: 70,
align: 'center',
tooltip: false,
},
  {
key: 'error_code',
label: '错误码',
width: 150,
tooltip: false,
},
  {
key: 'actions',
label: '操作',
width: 70,
fixed: 'right',
tooltip: false,
},
];

function errMsg(error: unknown) {
  return (error as ApiFail)?.message || '操作失败';
}

async function load() {
  loading.value = true;
  try {
    const { data } = await logsApi.list(query);
    rows.value = data.items;
    total.value = data.total;
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  query.page = 1;
  load();
}

function onReset() {
  query.system_code = '';
  query.module = '';
  query.user_login = '';
  query.alias = '';
  query.status = '';
  query.page = 1;
  load();
}

function openDetail(row: CallLog) {
  detail.value = row;
  detailVisible.value = true;
}

onMounted(load);
</script>

<template>
  <div>
    <PageToolbar title="调用日志" subtitle="全量调用明细与追踪">
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.system_code" placeholder="系统编码" clearable style="width: 140px" @keyup.enter="onSearch" />
          <el-input v-model="query.module" placeholder="模块" clearable style="width: 130px" @keyup.enter="onSearch" />
          <el-input v-model="query.user_login" placeholder="使用人" clearable style="width: 120px" @keyup.enter="onSearch" />
          <el-input v-model="query.alias" placeholder="模型别名" clearable style="width: 140px" @keyup.enter="onSearch" />
          <el-select v-model="query.status" placeholder="状态" clearable style="width: 140px">
            <el-option v-for="opt in statusOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
          </el-select>
        </QueryBar>
      </template>
    </PageToolbar>

    <PageTable
      v-model:page="query.page"
      v-model:page-size="query.size"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :total="total"
      :page-sizes="[20, 50, 100]"
      @page-change="load"
    >
      <template #status="{ row }">
        <el-tag :type="row.status === 'SUCCESS' ? 'success' : row.status === 'REJECTED' ? 'warning' : 'danger'" size="small">
          {{ row.status }}
        </el-tag>
      </template>
      <template #latency_ms="{ row }">{{ row.latency_ms != null ? `${row.latency_ms}ms` : '-' }}</template>
      <template #is_stream="{ row }">{{ row.is_stream ? '是' : '否' }}</template>
      <template #error_code="{ row }">
        <span v-if="row.error_code" class="err">{{ row.error_code }}</span>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
      </template>
    </PageTable>

    <el-drawer v-model="detailVisible" title="调用详情" size="520px">
      <template v-if="detail">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="请求 ID">
            <code class="code">{{ detail.request_id }}</code>
          </el-descriptions-item>
          <el-descriptions-item label="trace_id">{{ detail.trace_id || '-' }}</el-descriptions-item>
          <el-descriptions-item label="系统 / 模块 / 使用人">
            {{ detail.system_code }} / {{ detail.module || '-' }} / {{ detail.user_login || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="模型别名">{{ detail.alias }}</el-descriptions-item>
          <el-descriptions-item label="上游模型">{{ detail.upstream_model || '-' }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="detail.status === 'SUCCESS' ? 'success' : 'danger'" size="small">{{ detail.status }}</el-tag>
            <span v-if="detail.error_code" class="err" style="margin-left: 8px">{{ detail.error_code }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="Token">
            prompt {{ detail.prompt_tokens ?? 0 }} + completion {{ detail.completion_tokens ?? 0 }} = {{ detail.total_tokens ?? 0 }}
          </el-descriptions-item>
          <el-descriptions-item label="延迟">{{ detail.latency_ms ?? '-' }}ms（首 token {{ detail.first_token_ms ?? '-' }}ms）</el-descriptions-item>
          <el-descriptions-item label="重试次数">{{ detail.retry_count ?? 0 }}</el-descriptions-item>
          <el-descriptions-item label="时间">{{ formatTime(detail.created_at) }}</el-descriptions-item>
        </el-descriptions>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.err {
  color: #f56c6c;
  font-size: 12px;
}
.code {
  background: #f5f6fa;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}
</style>
