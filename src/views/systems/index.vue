<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { systemsApi } from '@/api';
import type { SystemInfo } from '@/api';
import type { ApiFail } from '@/utils/request';

const loading = ref(false);
const submitting = ref(false);
const rows = ref<SystemInfo[]>([]);
const total = ref(0);
const query = reactive({ page: 1, size: 20, keyword: '' });

const formVisible = ref(false);
const editing = ref(false);
const editingId = ref('');
const editingVersion = ref(0);
const form = reactive({
  system_code: '',
  name: '',
  access_mode: 'SDK_PYTHON',
  require_module: true,
  require_user: true,
  min_sdk_version: '',
  contact: '',
  remark: '',
});

const columns: PageTableColumn[] = [
  {
key: 'system_code',
label: '系统编码',
width: 140,
tooltip: false,
},
  { key: 'name', label: '名称', minWidth: 140 },
  {
key: 'access_mode',
label: '接入方式',
width: 130,
tooltip: false,
},
  {
key: 'required_fields',
label: '必传字段',
width: 130,
tooltip: false,
},
  {
key: 'status',
label: '状态',
width: 90,
align: 'center',
tooltip: false,
},
  {
key: 'created_at',
label: '创建时间',
width: 170,
format: 'time',
},
  {
key: 'actions',
label: '操作',
width: 160,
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
    const { data } = await systemsApi.list(query);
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
  query.page = 1;
  load();
}

function openCreate() {
  editing.value = false;
  Object.assign(form, {
    system_code: '',
    name: '',
    access_mode: 'SDK_PYTHON',
    require_module: true,
    require_user: true,
    min_sdk_version: '',
    contact: '',
    remark: '',
  });
  formVisible.value = true;
}

function openEdit(row: SystemInfo) {
  editing.value = true;
  editingId.value = row.id;
  editingVersion.value = row.version;
  Object.assign(form, {
    system_code: row.system_code,
    name: row.name,
    access_mode: row.access_mode,
    require_module: row.required_fields?.module !== false,
    require_user: row.required_fields?.user !== false,
    min_sdk_version: row.min_sdk_version || '',
    contact: row.contact || '',
    remark: row.remark || '',
  });
  formVisible.value = true;
}

async function onSubmit() {
  if (!form.system_code.trim() || !form.name.trim()) {
    ElMessage.warning('编码与名称必填');
    return;
  }
  submitting.value = true;
  try {
    const body = {
      system_code: form.system_code,
      name: form.name,
      access_mode: form.access_mode,
      required_fields: { module: form.require_module, user: form.require_user },
      min_sdk_version: form.min_sdk_version || undefined,
      contact: form.contact || undefined,
      remark: form.remark || undefined,
    };
    if (editing.value) {
      await systemsApi.update(editingId.value, { ...body, version: editingVersion.value, system_code: undefined });
    } else {
      await systemsApi.create(body);
    }
    ElMessage.success('已保存');
    formVisible.value = false;
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onToggle(row: SystemInfo, enable: boolean) {
  try {
    if (enable) {
      await systemsApi.enable(row.id, row.version);
    } else {
      await systemsApi.disable(row.id, row.version);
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
    <PageToolbar title="系统对接" subtitle="业务系统登记与接入契约">
      <template #right>
        <el-button v-permission="'system:edit'" type="primary" :icon="Plus" @click="openCreate">登记系统</el-button>
      </template>
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.keyword" placeholder="系统编码 / 名称" clearable @keyup.enter="onSearch" />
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
      <template #system_code="{ row }">
        <code class="code">{{ row.system_code }}</code>
      </template>
      <template #access_mode="{ row }">
        <el-tag size="small" effect="plain">{{ row.access_mode }}</el-tag>
      </template>
      <template #required_fields="{ row }">
        <span v-if="row.required_fields">
          {{ ['module', 'user'].filter((f) => row.required_fields?.[f] !== false).join(' / ') || '仅 system' }}
        </span>
        <span v-else>module / user</span>
      </template>
      <template #status="{ row }">
        <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
          {{ row.status === 'ACTIVE' ? '已启用' : '已停用' }}
        </el-tag>
      </template>
      <template #actions="{ row }">
        <el-button v-permission="'system:edit'" link type="primary" @click="openEdit(row)">编辑</el-button>
        <el-button
          v-if="row.status !== 'ACTIVE'"
          v-permission="'system:edit'"
          link
          type="success"
          @click="onToggle(row, true)"
        >
          启用
        </el-button>
        <el-button v-else v-permission="'system:edit'" link type="danger" @click="onToggle(row, false)">停用</el-button>
      </template>
    </PageTable>

    <el-dialog v-model="formVisible" :title="editing ? '编辑系统' : '登记系统'" width="520px">
      <el-form :model="form" label-width="110px">
        <el-form-item label="系统编码" required>
          <el-input v-model="form.system_code" :disabled="editing" placeholder="小写字母开头，如 sales_crm" />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="接入方式">
          <el-select v-model="form.access_mode" style="width: 100%">
            <el-option label="Python SDK" value="SDK_PYTHON" />
            <el-option label="Java SDK" value="SDK_JAVA" />
            <el-option label="LangChain" value="LANGCHAIN" />
            <el-option label="个人工具" value="PERSONAL_TOOL" />
            <el-option label="其他直连" value="DIRECT" />
          </el-select>
        </el-form-item>
        <el-form-item label="必传字段">
          <el-checkbox v-model="form.require_module">module</el-checkbox>
          <el-checkbox v-model="form.require_user">user</el-checkbox>
        </el-form-item>
        <el-form-item label="最低 SDK">
          <el-input v-model="form.min_sdk_version" placeholder="留空不校验，如 0.1.0" />
        </el-form-item>
        <el-form-item label="联系人">
          <el-input v-model="form.contact" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onSubmit">保存</el-button>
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
</style>
