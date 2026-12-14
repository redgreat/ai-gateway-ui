<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { settingsApi } from '@/api';
import type { SettingItem } from '@/api';
import type { ApiFail } from '@/utils/request';

const loading = ref(false);
const submitting = ref(false);
const allRows = ref<SettingItem[]>([]);
const rows = ref<SettingItem[]>([]);
const keyword = ref('');

const editVisible = ref(false);
const editForm = reactive({
  setting_key: '',
  setting_name: '',
  value: '',
  value_type: 'string' as string,
  is_secret: false,
  configured: false,
});

const createVisible = ref(false);
const createForm = reactive({
  setting_key: '',
  value: '',
  value_type: 'string',
  setting_name: '',
  is_secret: false,
  remark: '',
});

const columns: PageTableColumn[] = [
  {
key: 'setting_key',
label: '配置键',
minWidth: 200,
tooltip: false,
},
  { key: 'setting_name', label: '名称', minWidth: 140 },
  {
key: 'setting_value',
label: '当前值',
minWidth: 140,
tooltip: false,
},
  {
key: 'value_type',
label: '类型',
width: 90,
align: 'center',
},
  { key: 'remark', label: '说明', minWidth: 180 },
  {
key: 'updated_at',
label: '更新时间',
width: 170,
format: 'time',
},
  {
key: 'actions',
label: '操作',
width: 100,
fixed: 'right',
tooltip: false,
},
];

function errMsg(error: unknown) {
  return (error as ApiFail)?.message || '操作失败';
}

function displayValue(row: SettingItem): string {
  if (row.is_secret) {
    return row.configured ? '已配置（密文存储）' : '未配置';
  }
  const value = row.setting_value;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value ?? '');
}

async function load() {
  loading.value = true;
  try {
    const { data } = await settingsApi.list();
    allRows.value = data.items;
    applyFilter();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    loading.value = false;
  }
}

function applyFilter() {
  const kw = keyword.value.trim().toLowerCase();
  rows.value = kw
    ? allRows.value.filter(
        (row) =>
          row.setting_key.toLowerCase().includes(kw) ||
          row.setting_name.toLowerCase().includes(kw),
      )
    : allRows.value;
}

function onReset() {
  keyword.value = '';
  applyFilter();
}

function openEdit(row: SettingItem) {
  Object.assign(editForm, {
    setting_key: row.setting_key,
    setting_name: row.setting_name,
    value: row.is_secret
? ''
: displayRawValue(row),
    value_type: row.value_type,
    is_secret: row.is_secret,
    configured: Boolean(row.configured),
  });
  editVisible.value = true;
}

function displayRawValue(row: SettingItem): string {
  const value = row.setting_value;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value ?? '');
}

async function onSubmitEdit() {
  submitting.value = true;
  try {
    await settingsApi.update(editForm.setting_key, editForm.value);
    ElMessage.success('已保存（热生效，快照约 30s 内全节点生效）');
    editVisible.value = false;
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

function openCreate() {
  Object.assign(createForm, {
    setting_key: '',
    value: '',
    value_type: 'string',
    setting_name: '',
    is_secret: false,
    remark: '',
  });
  createVisible.value = true;
}

async function onSubmitCreate() {
  if (!createForm.setting_key.trim() || !createForm.setting_name.trim()) {
    ElMessage.warning('键与名称必填');
    return;
  }
  submitting.value = true;
  try {
    await settingsApi.create({ ...createForm, remark: createForm.remark || undefined });
    ElMessage.success('已创建');
    createVisible.value = false;
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <PageToolbar title="系统设置" subtitle="运行期业务参数：界面修改热生效；部署硬性配置在 config.yml（不在这里）">
      <template #right>
        <el-button v-permission="'setting:edit'" type="primary" :icon="Plus" @click="openCreate">新增配置</el-button>
      </template>
      <template #filters>
        <QueryBar :loading="loading" @search="applyFilter" @reset="onReset">
          <el-input v-model="keyword" placeholder="键 / 名称" clearable @keyup.enter="applyFilter" />
        </QueryBar>
      </template>
    </PageToolbar>

    <PageTable
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :total="0"
    >
      <template #setting_key="{ row }">
        <code class="code">{{ row.setting_key }}</code>
      </template>
      <template #setting_value="{ row }">
        <span :class="{ dim: row.is_secret }">{{ displayValue(row) }}</span>
        <el-tag v-if="row.is_secret" size="small" type="warning" effect="plain" style="margin-left: 6px">密文</el-tag>
      </template>
      <template #actions="{ row }">
        <el-button v-permission="'setting:edit'" link type="primary" @click="openEdit(row)">修改</el-button>
      </template>
    </PageTable>

    <!-- 修改值 -->
    <el-dialog v-model="editVisible" :title="`修改：${editForm.setting_name}`" width="520px">
      <el-form label-width="90px">
        <el-form-item label="配置键">
          <code class="code">{{ editForm.setting_key }}</code>
        </el-form-item>
        <el-form-item label="当前值">
          <el-input
            v-model="editForm.value"
            :type="editForm.value_type === 'json' ? 'textarea' : 'text'"
            :rows="3"
            :placeholder="editForm.is_secret ? (editForm.configured ? '留空则清除已配置值；输入新值覆盖' : '尚未配置') : ''"
          />
        </el-form-item>
        <el-form-item v-if="editForm.is_secret">
          <el-alert type="warning" :closable="false"
            title="密文配置：AES-256-GCM 加密落库，不回显原值；提交即覆盖" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onSubmitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 新增配置 -->
    <el-dialog v-model="createVisible" title="新增配置" width="520px">
      <el-alert type="info" :closable="false" style="margin-bottom: 12px"
        title="只新增运行期热调参数；部署硬性配置（数据库/密钥/OSS）请走 config.yml，两者键禁止重叠" />
      <el-form :model="createForm" label-width="90px">
        <el-form-item label="配置键" required>
          <el-input v-model="createForm.setting_key" placeholder="小写点分，如 invoke.feature_flag" />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="createForm.setting_name" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="createForm.value_type" style="width: 100%">
            <el-option label="字符串" value="string" />
            <el-option label="数字" value="number" />
            <el-option label="布尔" value="boolean" />
            <el-option label="JSON" value="json" />
          </el-select>
        </el-form-item>
        <el-form-item label="初始值">
          <el-input v-model="createForm.value" />
        </el-form-item>
        <el-form-item label="密文">
          <el-switch v-model="createForm.is_secret" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="createForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onSubmitCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.code {
  background: var(--bg-soft);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  font-size: 12px;
}
.dim {
  color: var(--text-muted);
}
</style>
