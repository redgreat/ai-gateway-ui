<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { keysApi, systemsApi } from '@/api';
import { useDict } from '@/composables/useDict';
import type { ApiKeyItem, SystemInfo } from '@/api';
import type { ApiFail } from '@/utils/request';

const keyTypeOptions = useDict('key_type');
const ownerTypeOptions = useDict('owner_type');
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

const columns: PageTableColumn[] = [
  { key: 'name', label: '名称', minWidth: 140 },
  {
key: 'key_prefix',
label: '前缀',
width: 130,
tooltip: false,
},
  { key: 'key_type', label: '类型', width: 110 },
  { key: 'owner_type', label: '归属', width: 110 },
  {
key: 'status',
label: '状态',
width: 90,
align: 'center',
tooltip: false,
},
  {
key: 'expires_at',
label: '过期时间',
width: 160,
tooltip: false,
},
  {
key: 'last_used_at',
label: '最近使用',
width: 160,
tooltip: false,
},
  {
key: 'actions',
label: '操作',
width: 120,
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
    const { data } = await keysApi.list(query);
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
  query.keyword = '';
  query.key_type = '';
  query.page = 1;
  load();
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
    <PageToolbar title="API Key" subtitle="签发与生命周期管理">
      <template #right>
        <el-button v-permission="'apikey:edit'" type="primary" :icon="Plus" @click="openCreate">签发 Key</el-button>
      </template>
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.keyword" placeholder="Key 名称" clearable @keyup.enter="onSearch" />
          <el-select v-model="query.key_type" placeholder="类型" clearable>
            <el-option v-for="opt in keyTypeOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
          </el-select>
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
      <template #key_prefix="{ row }">
        <code class="code">{{ row.key_prefix }}…</code>
      </template>
      <template #status="{ row }">
        <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
          {{ row.status === 'ACTIVE' ? '启用' : '停用' }}
        </el-tag>
      </template>
      <template #expires_at="{ row }">{{ row.expires_at ? formatTime(row.expires_at) : '永不过期' }}</template>
      <template #last_used_at="{ row }">{{ row.last_used_at ? formatTime(row.last_used_at) : '未使用' }}</template>
      <template #actions="{ row }">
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
    </PageTable>

    <el-dialog v-model="createVisible" title="签发 API Key" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="如：CRM 生产调用" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.key_type" style="width: 100%">
            <el-option v-for="opt in keyTypeOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
          </el-select>
        </el-form-item>
        <el-form-item label="归属">
          <el-select v-model="form.owner_type" style="width: 100%">
            <el-option v-for="opt in ownerTypeOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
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
