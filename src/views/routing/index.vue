<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { CircleClose, Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { routingApi } from '@/api';
import type { RoutingKill, RoutingRule } from '@/api';
import type { ApiFail } from '@/utils/request';

const tab = ref('rules');
const loading = ref(false);
const submitting = ref(false);

const rules = ref<RoutingRule[]>([]);
const rulesTotal = ref(0);
const rulesQuery = reactive({ page: 1, size: 20, layer: '' });

const kills = ref<RoutingKill[]>([]);
const killsTotal = ref(0);
const killsQuery = reactive({ page: 1, size: 20 });

const ruleVisible = ref(false);
const ruleEditing = ref(false);
const ruleEditingId = ref('');
const ruleEditingVersion = ref(0);
const ruleEditingTargetKey = ref('');
const ruleForm = reactive({
layer: 'SYSTEM',
metric: 'RPM',
window_unit: 'MINUTE',
threshold: 60,
remark: '',
});
const targetFields = reactive({
alias: '',
system_code: '',
module: '',
user: '',
});

const killVisible = ref(false);
const killForm = reactive({ layer: 'SYSTEM', reason: '' });
const killTarget = reactive({
alias: '',
system_code: '',
module: '',
user: '',
key_prefix: '',
});

function layerText(layer: string) {
  return {
    GLOBAL_DEFAULT: '全局默认',
    MODEL: '模型别名',
    API: 'API',
    SYSTEM: '系统',
    MODULE: '模块',
    USER: '人员',
    API_KEY: 'API Key',
  }[layer] || layer;
}

function resetTarget() {
  Object.assign(targetFields, {
alias: '',
system_code: '',
module: '',
user: '',
});
}

function windowText(unit: string) {
  return { MINUTE: '分钟', HOUR: '小时', DAY: '天' }[unit] || unit;
}
const ruleColumns: PageTableColumn[] = [
  {
key: 'layer',
label: '层级',
width: 110,
tooltip: false,
},
  {
key: 'target_key',
label: '限流对象',
minWidth: 170,
tooltip: false,
},
  {
key: 'threshold',
label: '限额',
width: 170,
tooltip: false,
},
  { key: 'action', label: '动作', width: 90 },
  {
key: 'is_enabled',
label: '启用',
width: 80,
align: 'center',
tooltip: false,
},
  { key: 'remark', label: '备注', minWidth: 120 },
  {
key: 'actions',
label: '操作',
width: 120,
fixed: 'right',
tooltip: false,
},
];

const killColumns: PageTableColumn[] = [
  {
key: 'target_key',
label: '关停对象',
minWidth: 170,
tooltip: false,
},
  { key: 'reason', label: '原因', minWidth: 150 },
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
width: 90,
fixed: 'right',
tooltip: false,
},
];

function errMsg(error: unknown) {
  return (error as ApiFail)?.message || '操作失败';
}

function buildTarget(fields: Record<string, string>, keys: string[]) {
  const target: Record<string, string> = {};
  for (const key of keys) {
    const value = fields[key]?.trim();
    if (value) target[key] = value;
  }
  return target;
}

function onSearchRules() {
  rulesQuery.page = 1;
  loadRules();
}

function onResetRules() {
  rulesQuery.layer = '';
  rulesQuery.page = 1;
  loadRules();
}

async function loadRules() {
  loading.value = true;
  try {
    const { data } = await routingApi.listRules(rulesQuery);
    rules.value = data.items;
    rulesTotal.value = data.total;
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    loading.value = false;
  }
}

async function loadKills() {
  loading.value = true;
  try {
    const { data } = await routingApi.listKills(killsQuery);
    kills.value = data.items;
    killsTotal.value = data.total;
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    loading.value = false;
  }
}

const TARGET_KEYS: Record<string, string[]> = {
  GLOBAL_DEFAULT: [],
  MODEL: ['alias'],
  SYSTEM: ['system_code'],
  MODULE: ['system_code', 'module'],
  USER: ['system_code', 'user'],
  API_KEY: ['key_prefix'],
};

function openRuleCreate() {
  ruleEditing.value = false;
  Object.assign(ruleForm, {
layer: 'SYSTEM',
metric: 'RPM',
window_unit: 'MINUTE',
threshold: 60,
remark: '',
});
  resetTarget();
  ruleVisible.value = true;
}

function openRuleEdit(row: RoutingRule) {
  ruleEditing.value = true;
  ruleEditingId.value = row.id;
  ruleEditingVersion.value = row.version;
  ruleEditingTargetKey.value = row.target_key;
  Object.assign(ruleForm, {
    layer: row.layer,
    metric: row.metric,
    window_unit: row.window_unit,
    threshold: row.threshold,
    remark: row.remark || '',
  });
  ruleVisible.value = true;
}

async function onSubmitRule() {
  submitting.value = true;
  try {
    if (ruleEditing.value) {
      await routingApi.updateRule(ruleEditingId.value, {
        version: ruleEditingVersion.value,
        threshold: ruleForm.threshold,
        action: 'REJECT',
        remark: ruleForm.remark || undefined,
      });
    } else {
      const keys = TARGET_KEYS[ruleForm.layer] ?? [];
      const target = buildTarget(targetFields, keys);
      if (keys.some((key) => !target[key])) {
        ElMessage.warning('请填全对象字段');
        submitting.value = false;
        return;
      }
      await routingApi.createRule({
        layer: ruleForm.layer,
        target,
        metric: ruleForm.metric,
        window_unit: ruleForm.window_unit,
        threshold: ruleForm.threshold,
        action: 'REJECT',
        remark: ruleForm.remark || undefined,
      });
    }
    ElMessage.success('已保存');
    ruleVisible.value = false;
    loadRules();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onRemoveRule(row: RoutingRule) {
  try {
    await routingApi.removeRule(row.id);
    ElMessage.success('已删除');
    loadRules();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

function openKillCreate() {
  Object.assign(killForm, { layer: 'SYSTEM', reason: '' });
  Object.assign(killTarget, {
alias: '',
system_code: '',
module: '',
user: '',
key_prefix: '',
});
  killVisible.value = true;
}

async function onSubmitKill() {
  if (!killForm.reason.trim()) {
    ElMessage.warning('原因必填');
    return;
  }
  const keys = TARGET_KEYS[killForm.layer] ?? [];
  const target = buildTarget(killTarget, keys);
  if (keys.some((key) => !target[key])) {
    ElMessage.warning('请填全关停对象字段');
    return;
  }
  submitting.value = true;
  try {
    await routingApi.createKill({ layer: killForm.layer, target, reason: killForm.reason });
    ElMessage.success('关停已生效');
    killVisible.value = false;
    loadKills();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onLift(row: RoutingKill) {
  try {
    await routingApi.liftKill(row.id);
    ElMessage.success('已解除');
    loadKills();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

onMounted(() => {
  loadRules();
  loadKills();
});
</script>

<template>
  <div>
    <PageToolbar title="路由策略" subtitle="限流规则与立即关停">
      <template #right>
        <el-button v-if="tab === 'rules'" v-permission="'routing:edit'" type="primary" :icon="Plus" @click="openRuleCreate">新建规则</el-button>
        <el-button v-else v-permission="'routing:kill'" type="danger" :icon="CircleClose" @click="openKillCreate">新建关停</el-button>
      </template>
      <template v-if="tab === 'rules'" #filters>
        <QueryBar :loading="loading" @search="onSearchRules" @reset="onResetRules">
          <el-select v-model="rulesQuery.layer" placeholder="层级" clearable>
            <el-option label="全局默认" value="GLOBAL_DEFAULT" />
            <el-option label="模型别名" value="MODEL" />
            <el-option label="系统" value="SYSTEM" />
            <el-option label="模块" value="MODULE" />
            <el-option label="人员" value="USER" />
          </el-select>
        </QueryBar>
      </template>
    </PageToolbar>

    <div class="tab-card">
      <el-tabs v-model="tab">
        <el-tab-pane label="限流规则" name="rules">
          <PageTable
            v-model:page="rulesQuery.page"
            :columns="ruleColumns"
            :rows="rules"
            :loading="loading"
            :total="rulesTotal"
            :page-size="rulesQuery.size"
            @page-change="loadRules"
          >
            <template #layer="{ row }">
              <el-tag size="small" effect="plain">{{ layerText(row.layer) }}</el-tag>
            </template>
            <template #target_key="{ row }">
              <code class="code">{{ row.target_key }}</code>
            </template>
            <template #threshold="{ row }">
              {{ row.threshold }} 次 / {{ windowText(row.window_unit) }}（{{ row.metric }}）
            </template>
            <template #action="{ row }">{{ row.action === 'REJECT' ? '拒绝' : row.action }}</template>
            <template #is_enabled="{ row }">
              <el-tag :type="row.is_enabled ? 'success' : 'info'" size="small">{{ row.is_enabled ? '启用' : '停用' }}</el-tag>
            </template>
            <template #actions="{ row }">
              <el-button v-permission="'routing:edit'" link type="primary" @click="openRuleEdit(row)">编辑</el-button>
              <el-popconfirm title="删除该规则？" @confirm="onRemoveRule(row)">
                <template #reference>
                  <el-button v-permission="'routing:edit'" link type="danger">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </PageTable>
        </el-tab-pane>

        <el-tab-pane label="立即关停" name="kills">
          <PageTable
            v-model:page="killsQuery.page"
            :columns="killColumns"
            :rows="kills"
            :loading="loading"
            :total="killsTotal"
            :page-size="killsQuery.size"
            @page-change="loadKills"
          >
            <template #target_key="{ row }">
              <code class="code">{{ row.target_key }}</code>
            </template>
            <template #status="{ row }">
              <el-tag :type="row.status === 'ACTIVE' ? 'danger' : 'info'" size="small">
                {{ row.status === 'ACTIVE' ? '生效中' : '已解除' }}
              </el-tag>
            </template>
            <template #actions="{ row }">
              <el-popconfirm v-if="row.status === 'ACTIVE'" title="解除该关停？" @confirm="onLift(row)">
                <template #reference>
                  <el-button v-permission="'routing:kill'" link type="warning">解除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </PageTable>
        </el-tab-pane>
      </el-tabs>
    </div>

    <!-- 规则表单 -->
    <el-dialog v-model="ruleVisible" :title="ruleEditing ? '编辑规则' : '新建限流规则'" width="520px">
      <el-form :model="ruleForm" label-width="110px">
        <el-form-item label="层级" required>
          <el-select v-model="ruleForm.layer" style="width: 100%" :disabled="ruleEditing" @change="resetTarget">
            <el-option label="全局默认" value="GLOBAL_DEFAULT" />
            <el-option label="模型别名" value="MODEL" />
            <el-option label="系统" value="SYSTEM" />
            <el-option label="模块" value="MODULE" />
            <el-option label="人员" value="USER" />
          </el-select>
        </el-form-item>
        <template v-if="!ruleEditing">
          <el-form-item v-if="ruleForm.layer === 'MODEL'" label="模型别名" required>
            <el-input v-model="targetFields.alias" placeholder="如 qwen-max" />
          </el-form-item>
          <el-form-item v-if="['SYSTEM', 'MODULE', 'USER'].includes(ruleForm.layer)" label="系统编码" required>
            <el-input v-model="targetFields.system_code" placeholder="如 crm" />
          </el-form-item>
          <el-form-item v-if="ruleForm.layer === 'MODULE'" label="模块名" required>
            <el-input v-model="targetFields.module" placeholder="如 visit_summary" />
          </el-form-item>
          <el-form-item v-if="ruleForm.layer === 'USER'" label="使用人" required>
            <el-input v-model="targetFields.user" placeholder="如 zhangsan" />
          </el-form-item>
        </template>
        <el-form-item v-else label="限流对象">
          <code class="code">{{ ruleEditingTargetKey }}</code>
        </el-form-item>
        <el-form-item label="指标">
          <el-select v-model="ruleForm.metric" style="width: 100%">
            <el-option label="请求数 RPM" value="RPM" />
            <el-option label="Token TPM" value="TPM" />
          </el-select>
        </el-form-item>
        <el-form-item label="窗口">
          <el-select v-model="ruleForm.window_unit" style="width: 100%">
            <el-option label="每分钟" value="MINUTE" />
            <el-option label="每小时" value="HOUR" />
            <el-option label="每天" value="DAY" />
          </el-select>
        </el-form-item>
        <el-form-item label="阈值" required>
          <el-input-number v-model="ruleForm.threshold" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="ruleForm.remark" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="ruleVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onSubmitRule">保存</el-button>
      </template>
    </el-dialog>

    <!-- 关停表单 -->
    <el-dialog v-model="killVisible" title="新建立即关停" width="520px">
      <el-alert type="error" :closable="false" title="关停秒级生效，该对象所有调用立即被拒绝" style="margin-bottom: 12px" />
      <el-form :model="killForm" label-width="100px">
        <el-form-item label="层级" required>
          <el-select v-model="killForm.layer" style="width: 100%">
            <el-option label="模型别名" value="MODEL" />
            <el-option label="系统" value="SYSTEM" />
            <el-option label="模块" value="MODULE" />
            <el-option label="人员" value="USER" />
            <el-option label="API Key" value="API_KEY" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="killForm.layer === 'MODEL'" label="模型别名" required>
          <el-input v-model="killTarget.alias" placeholder="如 qwen-max" />
        </el-form-item>
        <el-form-item v-if="['SYSTEM', 'MODULE', 'USER'].includes(killForm.layer)" label="系统编码" required>
          <el-input v-model="killTarget.system_code" placeholder="如 crm" />
        </el-form-item>
        <el-form-item v-if="killForm.layer === 'MODULE'" label="模块名" required>
          <el-input v-model="killTarget.module" />
        </el-form-item>
        <el-form-item v-if="killForm.layer === 'USER'" label="使用人" required>
          <el-input v-model="killTarget.user" />
        </el-form-item>
        <el-form-item v-if="killForm.layer === 'API_KEY'" label="Key 前缀" required>
          <el-input v-model="killTarget.key_prefix" placeholder="如 aigw-xxxx" />
        </el-form-item>
        <el-form-item label="原因" required>
          <el-input v-model="killForm.reason" type="textarea" :rows="2" placeholder="必填，留档审计" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="killVisible = false">取消</el-button>
        <el-button type="danger" :loading="submitting" @click="onSubmitKill">立即关停</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.tab-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
  padding: 6px 16px 16px;
}
.tab-card :deep(.page-table-wrapper) {
  border: none;
  box-shadow: none;
  padding: 8px 0 0;
}
.tab-card :deep(.page-table-wrapper:hover) {
  box-shadow: none;
  border-color: transparent;
}
.code {
  background: #f5f6fa;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}
.form-hint {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
  margin-top: 4px;
}
</style>
