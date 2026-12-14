<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { keysApi, systemsApi } from '@/api';
import type { ApiKeyItem, SystemInfo } from '@/api';
import type { ApiFail } from '@/utils/request';

const loading = ref(false);
const submitting = ref(false);
const rows = ref<ApiKeyItem[]>([]);
const total = ref(0);
const query = reactive({
page: 1,
size: 20,
keyword: '',
key_type: '',
});

const createVisible = ref(false);
const form = reactive({
name: '',
key_type: 'MODEL',
owner_type: 'SYSTEM',
bound_system_id: '',
expires_at: null as Date | null,
remark: '',
});
const systemOptions = ref<SystemInfo[]>([]);

const plaintextVisible = ref(false);
const plaintext = ref('');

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
    const { data } = await keysApi.list(query);
    rows.value = data.items;
    total.value = data.total;
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    loading.value = false;
  }
}

async function openCreate() {
  Object.assign(form, {
name: '',
key_type: 'MODEL',
owner_type: 'SYSTEM',
bound_system_id: '',
expires_at: null,
remark: '',
});
  if (systemOptions.value.length === 0) {
    const { data } = await systemsApi.list({ page: 1, size: 100 });
    systemOptions.value = data.items;
  }
  createVisible.value = true;
}

async function onCreate() {
  if (!form.name.trim()) {
    ElMessage.warning('请输入名称');
    return;
  }
  if (form.owner_type === 'SYSTEM' && !form.bound_system_id) {
    ElMessage.warning('请选择绑定系统');
    return;
  }
  submitting.value = true;
  try {
    const { data } = await keysApi.create({
      name: form.name,
      key_type: form.key_type,
      owner_type: form.owner_type,
      bound_system_id: form.owner_type === 'SYSTEM'
? form.bound_system_id
: undefined,
      expires_at: form.expires_at
? form.expires_at.toISOString()
: undefined,
      remark: form.remark || undefined,
    });
    createVisible.value = false;
    if (data.plaintext) {
      plaintext.value = data.plaintext;
      plaintextVisible.value = true;
    }
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function copyPlaintext() {
  await navigator.clipboard.writeText(plaintext.value);
  ElMessage.success('已复制');
}

async function onToggle(row: ApiKeyItem, enable: boolean) {
  try {
    if (enable) {
      await keysApi.enable(row.id);
    } else {
      await keysApi.disable(row.id);
    }
    ElMessage.success(enable ? '已启用' : '已停用');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

onMounted(load);
</script>

<template>
  <div>
    <el-card>
      <div class="toolbar">
        <el-input v-model="query.keyword" placeholder="Key 名称" clearable style="width: 220px" @change="load" />
        <el-select v-model="query.key_type" placeholder="类型" clearable style="width: 140px" @change="load">
          <el-option label="模型 Key" value="MODEL" />
          <el-option label="内部服务 Key" value="INTERNAL_SERVICE" />
        </el-select>
        <el-button v-permission="'apikey:edit'" type="primary" :icon="Plus" @click="openCreate">签发 Key</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" style="margin-top: 12px">
        <el-table-column prop="name" label="名称" min-width="140" />
        <el-table-column prop="key_prefix" label="前缀" width="130">
          <template #default="{ row }">
            <code class="code">{{ row.key_prefix }}…</code>
          </template>
        </el-table-column>
        <el-table-column prop="key_type" label="类型" width="110" />
        <el-table-column prop="owner_type" label="归属" width="110" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="过期时间" width="160">
          <template #default="{ row }">{{ row.expires_at ? formatTime(row.expires_at) : '永不过期' }}</template>
        </el-table-column>
        <el-table-column label="最近使用" width="160">
          <template #default="{ row }">{{ row.last_used_at ? formatTime(row.last_used_at) : '未使用' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'ACTIVE'"
              v-permission="'apikey:edit'"
              link
              type="danger"
              @click="onToggle(row, false)"
            >
停用
</el-button>
            <el-button v-else v-permission="'apikey:edit'" link type="success" @click="onToggle(row, true)">启用</el-button>
          </template>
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

    <el-dialog v-model="createVisible" title="签发 API Key" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="如：CRM 生产调用" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.key_type" style="width: 100%">
            <el-option label="模型 Key（调模型）" value="MODEL" />
            <el-option label="内部服务 Key" value="INTERNAL_SERVICE" />
          </el-select>
        </el-form-item>
        <el-form-item label="归属">
          <el-select v-model="form.owner_type" style="width: 100%">
            <el-option label="系统" value="SYSTEM" />
            <el-option label="个人" value="PERSONAL" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.owner_type === 'SYSTEM'" label="绑定系统">
          <el-select v-model="form.bound_system_id" style="width: 100%" filterable>
            <el-option v-for="sys in systemOptions" :key="sys.id" :label="`${sys.name}（${sys.system_code}）`" :value="sys.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="有效期">
          <el-date-picker v-model="form.expires_at" type="datetime" placeholder="留空永不过期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onCreate">签发</el-button>
      </template>
    </el-dialog>

    <!-- 明文只展示一次 -->
    <el-dialog v-model="plaintextVisible" title="Key 签发成功" width="560px" :close-on-click-modal="false">
      <el-alert type="warning" :closable="false" title="明文只展示这一次，请立即复制保存" style="margin-bottom: 12px" />
      <div class="plaintext-box">
        <code>{{ plaintext }}</code>
        <el-button size="small" type="primary" @click="copyPlaintext">复制</el-button>
      </div>
      <template #footer>
        <el-button type="primary" @click="plaintextVisible = false">我已保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  gap: 12px;
}
.toolbar .el-button {
  margin-left: auto;
}
.code {
  background: #f5f6fa;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}
.plaintext-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f5f6fa;
  padding: 12px;
  border-radius: 6px;
  word-break: break-all;
}
</style>
