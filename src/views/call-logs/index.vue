<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import { logsApi } from '@/api';
import type { CallLog } from '@/api';
import type { ApiFail } from '@/utils/request';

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

function openDetail(row: CallLog) {
  detail.value = row;
  detailVisible.value = true;
}

onMounted(load);
</script>

<template>
  <div>
    <el-card>
      <div class="filters">
        <el-input v-model="query.system_code" placeholder="系统编码" clearable style="width: 150px" @change="load" />
        <el-input v-model="query.module" placeholder="模块" clearable style="width: 150px" @change="load" />
        <el-input v-model="query.user_login" placeholder="使用人" clearable style="width: 130px" @change="load" />
        <el-input v-model="query.alias" placeholder="模型别名" clearable style="width: 150px" @change="load" />
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 130px" @change="load">
          <el-option label="成功" value="SUCCESS" />
          <el-option label="失败" value="FAILED" />
          <el-option label="被拒绝" value="REJECTED" />
        </el-select>
        <el-button :icon="Refresh" @click="load">刷新</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" style="margin-top: 12px" size="small">
        <el-table-column label="时间" width="160">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column prop="system_code" label="系统" width="100" />
        <el-table-column prop="module" label="模块" width="130" show-overflow-tooltip />
        <el-table-column prop="user_login" label="使用人" width="100" show-overflow-tooltip />
        <el-table-column prop="alias" label="别名" width="130" show-overflow-tooltip />
        <el-table-column prop="upstream_model" label="上游模型" width="130" show-overflow-tooltip />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'SUCCESS' ? 'success' : row.status === 'REJECTED' ? 'warning' : 'danger'" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Token" width="100" align="right">
          <template #default="{ row }">{{ row.total_tokens ?? '-' }}</template>
        </el-table-column>
        <el-table-column label="延迟" width="90" align="right">
          <template #default="{ row }">{{ row.latency_ms != null ? `${row.latency_ms}ms` : '-' }}</template>
        </el-table-column>
        <el-table-column label="流式" width="60">
          <template #default="{ row }">{{ row.is_stream ? '是' : '否' }}</template>
        </el-table-column>
        <el-table-column prop="error_code" label="错误码" width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.error_code" class="err">{{ row.error_code }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.size"
        :total="total"
        layout="total, prev, pager, next, sizes"
        :page-sizes="[20, 50, 100]"
        style="margin-top: 12px; justify-content: flex-end"
        @current-change="load"
        @size-change="load"
      />
    </el-card>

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
.filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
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
