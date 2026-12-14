<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { PageToolbar } from '@/components';
import { channelsApi, modelsApi } from '@/api';
import type { AliasRoute, ModelAlias, ModelRevision } from '@/api';
import type { ApiFail } from '@/utils/request';

const route = useRoute();
const id = route.params.id as string;

const loading = ref(false);
const submitting = ref(false);
const alias = ref<ModelAlias | null>(null);
const routes = ref<AliasRoute[]>([]);
const revisions = ref<ModelRevision[]>([]);

const routeVisible = ref(false);
const routeForm = reactive({ channel_model_id: '', weight: 1 });
const channelModelOptions = ref<{ id: string; label: string }[]>([]);

const statusText = computed(() => ({ DRAFT: '草稿', PUBLISHED: '已发布', DISABLED: '已停用' }[alias.value?.status || ''] || alias.value?.status));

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
    const { data } = await modelsApi.detail(id);
    alias.value = data;
    routes.value = data.routes || [];
    const revResp = await modelsApi.revisions(id);
    revisions.value = revResp.data.items || [];
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    loading.value = false;
  }
}

async function openAddRoute() {
  // 加载所有启用渠道的上游模型作为选项
  channelModelOptions.value = [];
  const { data } = await channelsApi.list({ page: 1, size: 100 });
  for (const channel of data.items) {
    const modelsResp = await channelsApi.listModels(channel.id);
    for (const model of modelsResp.data.items || []) {
      channelModelOptions.value.push({
        id: model.id,
        label: `${channel.name} / ${model.upstream_model}`,
      });
    }
  }
  routeVisible.value = true;
}

async function onAddRoute() {
  if (!routeForm.channel_model_id) {
    ElMessage.warning('请选择渠道模型');
    return;
  }
  submitting.value = true;
  try {
    await modelsApi.addRoute(id, { channel_model_id: routeForm.channel_model_id, weight: routeForm.weight });
    ElMessage.success('已添加');
    routeVisible.value = false;
    routeForm.channel_model_id = '';
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onWeightChange(row: AliasRoute, weight: number) {
  try {
    await modelsApi.updateRoute(row.id, { weight });
    row.weight = weight;
    ElMessage.success('权重已更新');
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onRemoveRoute(row: AliasRoute) {
  try {
    await modelsApi.removeRoute(row.id);
    ElMessage.success('已移除');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onPublish() {
  try {
    await modelsApi.publish(id, alias.value!.version);
    ElMessage.success('已发布');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onDisable() {
  try {
    await modelsApi.disable(id, alias.value!.version);
    ElMessage.success('已停用');
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

async function onRollback(row: ModelRevision) {
  try {
    await modelsApi.rollback(id, row.id);
    ElMessage.success(`已回滚到修订 ${row.revision_no}`);
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

onMounted(load);
</script>

<template>
  <div v-loading="loading">
    <PageToolbar v-if="alias" title="模型别名详情" :subtitle="alias.alias" />
    <el-card v-if="alias">
      <template #header>
        <div class="header">
          <span class="title">别名：{{ alias.alias }}</span>
          <el-tag :type="alias.status === 'PUBLISHED' ? 'success' : 'warning'" size="small">{{ statusText }}</el-tag>
          <div class="actions">
            <el-button
              v-if="alias.status === 'DRAFT'"
              v-permission="'model:publish'"
              type="success"
              size="small"
              @click="onPublish"
            >
发布
</el-button>
            <el-button
              v-if="alias.status === 'PUBLISHED'"
              v-permission="'model:publish'"
              type="danger"
              size="small"
              @click="onDisable"
            >
停用
</el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="ID">{{ alias.id }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ alias.modality }}</el-descriptions-item>
        <el-descriptions-item label="说明" :span="2">{{ alias.description || '-' }}</el-descriptions-item>
      </el-descriptions>

      <div class="section">
        <div class="section-header">
          <span>候选线路（按权重故障转移）</span>
          <el-button v-permission="'model:edit'" size="small" type="primary" @click="openAddRoute">添加线路</el-button>
        </div>
        <el-table :data="routes" size="small">
          <el-table-column label="渠道 / 上游模型" min-width="200">
            <template #default="{ row }">
              {{ row.channel_name || row.channel_model_id }} / {{ row.upstream_model || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="权重" width="130">
            <template #default="{ row }">
              <el-input-number
                :model-value="row.weight ?? 1"
                :min="0"
                :max="100"
                size="small"
                @change="(v: number) => onWeightChange(row, v)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="90">
            <template #default="{ row }">
              <el-popconfirm title="移除该线路？" @confirm="onRemoveRoute(row)">
                <template #reference>
                  <el-button v-permission="'model:edit'" link type="danger" size="small">移除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
        <el-alert v-if="routes.length === 0" type="warning" :closable="false" title="没有候选线路时别名不能发布" style="margin-top: 8px" />
      </div>

      <div class="section">
        <div class="section-header">
          <span>发布修订</span>
        </div>
        <el-table :data="revisions" size="small">
          <el-table-column prop="revision_no" label="修订号" width="90" />
          <el-table-column prop="status" label="状态" width="100" />
          <el-table-column prop="created_at" label="创建时间" width="170">
            <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-popconfirm title="回滚到此修订？运行流量立即切换" @confirm="onRollback(row)">
                <template #reference>
                  <el-button v-permission="'model:publish'" link type="warning" size="small">回滚</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <el-dialog v-model="routeVisible" title="添加候选线路" width="480px">
      <el-form label-width="110px">
        <el-form-item label="渠道模型" required>
          <el-select v-model="routeForm.channel_model_id" style="width: 100%" placeholder="选择 渠道/上游模型" filterable>
            <el-option v-for="opt in channelModelOptions" :key="opt.id" :label="opt.label" :value="opt.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="权重">
          <el-input-number v-model="routeForm.weight" :min="1" :max="100" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="routeVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onAddRoute">添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  gap: 12px;
}
.title {
  font-weight: 600;
}
.actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}
.section {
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
