<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { modelsApi } from '@/api';
import { useDict } from '@/composables/useDict';
import type { ModelAlias } from '@/api';
import type { ApiFail } from '@/utils/request';

const router = useRouter();
const statusOptions = useDict('alias_status');
const loading = ref(false);
const submitting = ref(false);
const rows = ref<ModelAlias[]>([]);
const total = ref(0);
const query = reactive({
page: 1,
size: 20,
keyword: '',
status: '',
});

const createVisible = ref(false);
const createForm = reactive({ alias: '', modality: 'CHAT', description: '' });

function statusText(status: string) {
  return { DRAFT: '草稿', PUBLISHED: '已发布', DISABLED: '已停用' }[status] || status;
}
function statusType(status: string) {
  return status === 'PUBLISHED'
? 'success'
: status === 'DISABLED'
? 'info'
: 'warning';
}
const columns: PageTableColumn[] = [
  {
key: 'alias',
label: '别名',
minWidth: 150,
tooltip: false,
},
  { key: 'modality', label: '类型', width: 110 },
  {
key: 'status',
label: '状态',
width: 100,
align: 'center',
tooltip: false,
},
  { key: 'description', label: '说明', minWidth: 180 },
  {
key: 'created_at',
label: '创建时间',
width: 170,
format: 'time',
},
  {
key: 'actions',
label: '操作',
width: 200,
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
    const { data } = await modelsApi.list(query);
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
  query.status = '';
  query.page = 1;
  load();
}

function openCreate() {
  Object.assign(createForm, { alias: '', modality: 'CHAT', description: '' });
  createVisible.value = true;
}

async function onCreate() {
  if (!createForm.alias.trim()) {
    ElMessage.warning('请输入别名');
    return;
  }
  submitting.value = true;
  try {
    await modelsApi.create({ ...createForm });
    ElMessage.success('创建成功');
    createVisible.value = false;
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onPublish(row: ModelAlias) {
  try {
    await modelsApi.publish(row.id, row.version);
    ElMessage.success('已发布');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onDisable(row: ModelAlias) {
  try {
    await modelsApi.disable(row.id, row.version);
    ElMessage.success('已停用');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

onMounted(load);
</script>

<template>
  <div>
    <PageToolbar title="模型别名" subtitle="业务调用入口：别名 + 候选线路 + 发布">
      <template #right>
        <el-button v-permission="'model:edit'" type="primary" :icon="Plus" @click="openCreate">新建别名</el-button>
      </template>
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.keyword" placeholder="别名" clearable @keyup.enter="onSearch" />
          <el-select v-model="query.status" placeholder="状态" clearable>
            <el-option v-for="opt in statusOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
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
      <template #alias="{ row }">
        <el-link type="primary" @click="router.push(`/models/${row.id}`)">{{ row.alias }}</el-link>
      </template>
      <template #status="{ row }">
        <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="router.push(`/models/${row.id}`)">详情</el-button>
        <el-button
          v-if="row.status === 'DRAFT'"
          v-permission="'model:publish'"
          link
          type="success"
          @click="onPublish(row)"
        >
          发布
        </el-button>
        <el-button
          v-if="row.status === 'PUBLISHED'"
          v-permission="'model:publish'"
          link
          type="danger"
          @click="onDisable(row)"
        >
          停用
        </el-button>
      </template>
    </PageTable>

    <el-dialog v-model="createVisible" title="新建模型别名" width="460px">
      <el-form :model="createForm" label-width="90px">
        <el-form-item label="别名" required>
          <el-input v-model="createForm.alias" placeholder="业务调用用名，如 qwen-max" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="createForm.modality" style="width: 100%">
            <el-option label="对话 CHAT" value="CHAT" />
            <el-option label="向量 EMBEDDING" value="EMBEDDING" />
            <el-option label="语音 ASR" value="ASR" />
            <el-option label="图像 IMAGE" value="IMAGE" />
          </el-select>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="createForm.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>
