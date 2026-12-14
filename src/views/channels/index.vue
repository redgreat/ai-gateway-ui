<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { channelsApi } from '@/api';
import { useDict } from '@/composables/useDict';
import type { Channel, ChannelModel } from '@/api';
import type { ApiFail } from '@/utils/request';

const protocolOptions = useDict('channel_protocol');
const channelStatusOptions = useDict('channel_status');
const modalityOptions = useDict('modality');

const loading = ref(false);
const submitting = ref(false);
const rows = ref<Channel[]>([]);
const total = ref(0);
const testingId = ref('');
const query = reactive({
page: 1,
size: 20,
keyword: '',
admin_status: '',
});

const createVisible = ref(false);
const createFormRef = ref<FormInstance>();
const createForm = reactive({
name: '',
protocol: 'OPENAI_COMPATIBLE',
base_url: '',
secret: '',
remark: '',
});
const createRules: FormRules = {
  name: [
{ required: true, message: '请输入名称', trigger: 'blur' },
],
  base_url: [
{ required: true, message: '请输入 Base URL', trigger: 'blur' },
],
  secret: [
{ required: true, message: '请输入上游密钥', trigger: 'blur' },
],
};

const detailVisible = ref(false);
const current = ref<Channel | null>(null);
const channelModels = ref<ChannelModel[]>([]);
const modelFormVisible = ref(false);
const modelForm = reactive({ upstream_model: '', modality: 'CHAT', stream: true });

function statusText(status: string) {
  return { PENDING: '待验证', ACTIVE: '已启用', DISABLED: '已停用' }[status] || status;
}
const columns: PageTableColumn[] = [
  { key: 'name', label: '名称', minWidth: 140 },
  {
key: 'protocol',
label: '协议',
width: 150,
tooltip: false,
},
  { key: 'base_url', label: 'Base URL', minWidth: 220 },
  {
key: 'admin_status',
label: '状态',
width: 100,
align: 'center',
tooltip: false,
},
  {
key: 'last_test_ok',
label: '测连',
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
width: 260,
fixed: 'right',
tooltip: false,
},
];

function statusType(status: string) {
  return status === 'ACTIVE'
? 'success'
: status === 'DISABLED'
? 'info'
: 'warning';
}
function errMsg(error: unknown) {
  return (error as ApiFail)?.message || '操作失败';
}

async function load() {
  loading.value = true;
  try {
    const { data } = await channelsApi.list(query);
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
  query.admin_status = '';
  query.page = 1;
  load();
}

function openCreate() {
  Object.assign(createForm, {
name: '',
protocol: 'OPENAI_COMPATIBLE',
base_url: '',
secret: '',
remark: '',
});
  createVisible.value = true;
}

async function onCreate() {
  await createFormRef.value?.validate();
  submitting.value = true;
  try {
    await channelsApi.create({ ...createForm });
    ElMessage.success('创建成功');
    createVisible.value = false;
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function openDetail(row: Channel) {
  current.value = row;
  detailVisible.value = true;
  const { data } = await channelsApi.listModels(row.id);
  channelModels.value = data.items || [];
}

async function onTest(row: Channel) {
  testingId.value = row.id;
  try {
    const { data } = await channelsApi.test(row.id);
    if (data.ok) {
      ElMessage.success(`测连通过（${data.latency_ms ?? '-'}ms）`);
    } else {
      ElMessage.error(`测连失败：${data.error || '上游无响应'}`);
    }
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    testingId.value = '';
  }
}

async function onActivate(row: Channel) {
  try {
    await channelsApi.activate(row.id, row.version);
    ElMessage.success('已启用');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onDisable(row: Channel) {
  try {
    await channelsApi.disable(row.id, row.version);
    ElMessage.success('已停用');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onAddModel() {
  if (!modelForm.upstream_model.trim()) {
    ElMessage.warning('请输入模型名');
    return;
  }
  submitting.value = true;
  try {
    await channelsApi.addModel(current.value!.id, {
      upstream_model: modelForm.upstream_model,
      modality: modelForm.modality,
      capabilities: { stream: modelForm.stream },
    });
    ElMessage.success('已添加');
    modelFormVisible.value = false;
    modelForm.upstream_model = '';
    openDetail(current.value!);
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onToggleModel(row: ChannelModel, enabled: boolean) {
  try {
    await channelsApi.updateModel(row.id, { version: row.version, is_enabled: enabled });
    row.is_enabled = enabled;
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onRemoveModel(row: ChannelModel) {
  try {
    await channelsApi.removeModel(row.id);
    ElMessage.success('已删除');
    openDetail(current.value!);
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

onMounted(load);
</script>

<template>
  <div>
    <PageToolbar title="渠道" subtitle="上游渠道接入与测连">
      <template #right>
        <el-button v-permission="'channel:edit'" type="primary" :icon="Plus" @click="openCreate">新建渠道</el-button>
      </template>
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.keyword" placeholder="渠道名称" clearable @keyup.enter="onSearch" />
          <el-select v-model="query.admin_status" placeholder="状态" clearable>
            <el-option v-for="opt in channelStatusOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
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
      <template #protocol="{ row }">
        <el-tag size="small" effect="plain">{{ row.protocol }}</el-tag>
      </template>
      <template #admin_status="{ row }">
        <el-tag :type="statusType(row.admin_status)" size="small">{{ statusText(row.admin_status) }}</el-tag>
      </template>
      <template #last_test_ok="{ row }">
        <el-tag v-if="row.last_test_ok" type="success" size="small" effect="plain">通过</el-tag>
        <span v-else class="dim">未通过</span>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="openDetail(row)">详情</el-button>
        <el-button v-permission="'channel:edit'" link type="primary" :loading="testingId === row.id" @click="onTest(row)">测连</el-button>
        <el-button
          v-if="row.admin_status !== 'ACTIVE'"
          v-permission="'channel:edit'"
          link
          type="success"
          @click="onActivate(row)"
        >
          启用
        </el-button>
        <el-button
          v-if="row.admin_status === 'ACTIVE'"
          v-permission="'channel:edit'"
          link
          type="danger"
          @click="onDisable(row)"
        >
          停用
        </el-button>
      </template>
    </PageTable>

    <!-- 新建渠道 -->
    <el-dialog v-model="createVisible" title="新建渠道" width="560px">
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="110px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="createForm.name" placeholder="如：阿里百炼-生产" />
        </el-form-item>
        <el-form-item label="协议" prop="protocol">
          <el-select v-model="createForm.protocol" style="width: 100%">
            <el-option v-for="opt in protocolOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
          </el-select>
        </el-form-item>
        <el-form-item label="Base URL" prop="base_url">
          <el-input v-model="createForm.base_url" placeholder="https://dashscope.aliyuncs.com/compatible-mode" />
        </el-form-item>
        <el-form-item label="上游密钥" prop="secret">
          <el-input v-model="createForm.secret" type="password" show-password placeholder="加密落库，不回显" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="createForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 渠道详情抽屉 -->
    <el-drawer v-model="detailVisible" :title="`渠道详情：${current?.name || ''}`" size="620px">
      <template v-if="current">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="ID">{{ current.id }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ statusText(current.admin_status) }}</el-descriptions-item>
          <el-descriptions-item label="协议">{{ current.protocol }}</el-descriptions-item>
          <el-descriptions-item label="Base URL" :span="2">{{ current.base_url }}</el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">{{ current.remark || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div class="drawer-section">
          <div class="section-header">
            <span>上游模型</span>
            <el-button v-permission="'channel:edit'" size="small" type="primary" @click="modelFormVisible = true">添加模型</el-button>
          </div>
          <el-table :data="channelModels" size="small">
            <el-table-column prop="upstream_model" label="上游模型名" min-width="150" />
            <el-table-column prop="modality" label="类型" width="90" />
            <el-table-column label="启用" width="80">
              <template #default="{ row }">
                <el-switch
                  :model-value="row.is_enabled"
                  size="small"
                  @change="(v: boolean) => onToggleModel(row, v)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80">
              <template #default="{ row }">
                <el-popconfirm title="删除该上游模型？" @confirm="onRemoveModel(row)">
                  <template #reference>
                    <el-button v-permission="'channel:edit'" link type="danger" size="small">删除</el-button>
                  </template>
                </el-popconfirm>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </template>
    </el-drawer>

    <!-- 添加模型 -->
    <el-dialog v-model="modelFormVisible" title="添加上游模型" width="460px">
      <el-form :model="modelForm" label-width="100px">
        <el-form-item label="模型名" required>
          <el-input v-model="modelForm.upstream_model" placeholder="上游真实模型名，如 qwen-max" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="modelForm.modality" style="width: 100%">
            <el-option v-for="opt in modalityOptions" :key="opt.item_value" :label="opt.item_label" :value="opt.item_value" />
          </el-select>
        </el-form-item>
        <el-form-item label="支持流式">
          <el-switch v-model="modelForm.stream" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modelFormVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onAddModel">添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.dim {
  color: #c0c4cc;
  font-size: 12px;
}
.drawer-section {
  margin-top: 20px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: 600;
}
</style>
