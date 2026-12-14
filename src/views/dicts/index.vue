<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { PageTable, PageToolbar, QueryBar } from '@/components';
import type { PageTableColumn } from '@/components';
import { dictApi } from '@/api';
import { invalidateDicts } from '@/composables/useDict';
import type { DictItem, DictType } from '@/api';
import type { ApiFail } from '@/utils/request';

const loading = ref(false);
const submitting = ref(false);
const rows = ref<DictType[]>([]);
const total = ref(0);
const query = reactive({ page: 1, size: 20, keyword: '' });

const typeVisible = ref(false);
const typeEditing = ref(false);
const typeForm = reactive({
  type_code: '',
  type_name: '',
  status: 'ACTIVE',
  remark: '',
  version: 0,
});

const drawerVisible = ref(false);
const currentType = ref<DictType | null>(null);
const items = ref<DictItem[]>([]);
const itemsLoading = ref(false);

const itemVisible = ref(false);
const itemEditing = ref(false);
const itemForm = reactive({
  id: '',
  item_value: '',
  item_label: '',
  sort: 0,
  status: 'ACTIVE',
  remark: '',
  version: 0,
});

const columns: PageTableColumn[] = [
  {
key: 'type_code',
label: '类型编码',
minWidth: 180,
tooltip: false,
},
  { key: 'type_name', label: '名称', minWidth: 140 },
  {
key: 'is_system',
label: '内置',
width: 80,
align: 'center',
tooltip: false,
},
  {
key: 'item_count',
label: '字典项',
width: 90,
align: 'right',
},
  {
key: 'status',
label: '状态',
width: 90,
align: 'center',
tooltip: false,
},
  {
key: 'updated_at',
label: '更新时间',
width: 170,
format: 'time',
},
  {
key: 'actions',
label: '操作',
width: 170,
fixed: 'right',
tooltip: false,
},
];

const itemColumns: PageTableColumn[] = [
  {
key: 'item_value',
label: '取值',
minWidth: 140,
tooltip: false,
},
  { key: 'item_label', label: '显示名', minWidth: 120 },
  {
key: 'sort',
label: '排序',
width: 80,
align: 'right',
},
  {
key: 'status',
label: '状态',
width: 90,
align: 'center',
tooltip: false,
},
  {
key: 'actions',
label: '操作',
width: 130,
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
    const { data } = await dictApi.listTypes(query);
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

function openTypeCreate() {
  typeEditing.value = false;
  Object.assign(typeForm, {
type_code: '',
type_name: '',
status: 'ACTIVE',
remark: '',
version: 0,
});
  typeVisible.value = true;
}

function openTypeEdit(row: DictType) {
  typeEditing.value = true;
  Object.assign(typeForm, {
    type_code: row.type_code,
    type_name: row.type_name,
    status: row.status,
    remark: row.remark || '',
    version: row.version,
  });
  typeVisible.value = true;
}

async function onSubmitType() {
  if (!typeForm.type_code.trim() || !typeForm.type_name.trim()) {
    ElMessage.warning('编码与名称必填');
    return;
  }
  submitting.value = true;
  try {
    if (typeEditing.value) {
      await dictApi.updateType(typeForm.type_code, {
        type_name: typeForm.type_name,
        status: typeForm.status,
        remark: typeForm.remark || null,
        version: typeForm.version,
      });
    } else {
      await dictApi.createType({
        type_code: typeForm.type_code,
        type_name: typeForm.type_name,
        remark: typeForm.remark || undefined,
      });
    }
    ElMessage.success('已保存');
    invalidateDicts();
    typeVisible.value = false;
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function openItems(row: DictType) {
  currentType.value = row;
  drawerVisible.value = true;
  await loadItems();
}

async function loadItems() {
  if (!currentType.value) return;
  itemsLoading.value = true;
  try {
    const { data } = await dictApi.listItems(currentType.value.type_code);
    items.value = data.items;
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    itemsLoading.value = false;
  }
}

function openItemCreate() {
  itemEditing.value = false;
  Object.assign(itemForm, {
id: '',
item_value: '',
item_label: '',
sort: 0,
status: 'ACTIVE',
remark: '',
version: 0,
});
  itemVisible.value = true;
}

function openItemEdit(row: DictItem) {
  itemEditing.value = true;
  Object.assign(itemForm, {
    id: row.id,
    item_value: row.item_value,
    item_label: row.item_label,
    sort: row.sort,
    status: row.status,
    remark: row.remark || '',
    version: row.version,
  });
  itemVisible.value = true;
}

async function onSubmitItem() {
  if (!currentType.value) return;
  if (!itemForm.item_value.trim() || !itemForm.item_label.trim()) {
    ElMessage.warning('取值与显示名必填');
    return;
  }
  submitting.value = true;
  try {
    if (itemEditing.value) {
      await dictApi.updateItem(itemForm.id, {
        item_label: itemForm.item_label,
        sort: itemForm.sort,
        status: itemForm.status,
        remark: itemForm.remark || null,
        version: itemForm.version,
      });
    } else {
      await dictApi.createItem(currentType.value.type_code, {
        item_value: itemForm.item_value,
        item_label: itemForm.item_label,
        sort: itemForm.sort,
        remark: itemForm.remark || undefined,
      });
    }
    ElMessage.success('已保存');
    invalidateDicts();
    itemVisible.value = false;
    loadItems();
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  } finally {
    submitting.value = false;
  }
}

async function onRemoveItem(row: DictItem) {
  try {
    await dictApi.removeItem(row.id);
    ElMessage.success('已删除');
    invalidateDicts();
    loadItems();
    load();
  } catch (error) {
    ElMessage.error(errMsg(error));
  }
}

onMounted(load);
</script>

<template>
  <div>
    <PageToolbar title="字典管理" subtitle="枚举的可配置化载体；内置字典随迁移下发，禁删禁改值">
      <template #right>
        <el-button v-permission="'setting:edit'" type="primary" :icon="Plus" @click="openTypeCreate">新建类型</el-button>
      </template>
      <template #filters>
        <QueryBar :loading="loading" @search="onSearch" @reset="onReset">
          <el-input v-model="query.keyword" placeholder="编码 / 名称" clearable @keyup.enter="onSearch" />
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
      <template #type_code="{ row }">
        <el-link type="primary" @click="openItems(row)">
          <code class="code">{{ row.type_code }}</code>
        </el-link>
      </template>
      <template #is_system="{ row }">
        <el-tag v-if="row.is_system" size="small" type="warning" effect="plain">内置</el-tag>
        <span v-else class="dim">自定义</span>
      </template>
      <template #status="{ row }">
        <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
          {{ row.status === 'ACTIVE' ? '启用' : '停用' }}
        </el-tag>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="openItems(row)">字典项</el-button>
        <el-button v-permission="'setting:edit'" link type="primary" @click="openTypeEdit(row)">编辑</el-button>
      </template>
    </PageTable>

    <!-- 类型表单 -->
    <el-dialog v-model="typeVisible" :title="typeEditing ? '编辑字典类型' : '新建字典类型'" width="480px">
      <el-form :model="typeForm" label-width="100px">
        <el-form-item label="类型编码" required>
          <el-input v-model="typeForm.type_code" :disabled="typeEditing" placeholder="小写蛇形，如 channel_protocol" />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="typeForm.type_name" />
        </el-form-item>
        <el-form-item v-if="typeEditing" label="状态">
          <el-select v-model="typeForm.status" style="width: 100%">
            <el-option label="启用" value="ACTIVE" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="typeForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onSubmitType">保存</el-button>
      </template>
    </el-dialog>

    <!-- 字典项抽屉 -->
    <el-drawer v-model="drawerVisible" :title="`字典项：${currentType?.type_name || ''}`" size="640px">
      <template v-if="currentType">
        <div class="drawer-header">
          <code class="code">{{ currentType.type_code }}</code>
          <el-button v-permission="'setting:edit'" size="small" type="primary" @click="openItemCreate">新增字典项</el-button>
        </div>
        <el-alert v-if="currentType.is_system" type="warning" :closable="false" style="margin-bottom: 10px"
          title="内置字典：代码引用的枚举，只能改显示名/排序/状态，不能改取值或删除" />
        <PageTable
          :columns="itemColumns"
          :rows="items"
          :loading="itemsLoading"
          :total="0"
        >
          <template #item_value="{ row }">
            <code class="code">{{ row.item_value }}</code>
          </template>
          <template #status="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '启用' : '停用' }}
            </el-tag>
          </template>
          <template #actions="{ row }">
            <el-button v-permission="'setting:edit'" link type="primary" size="small" @click="openItemEdit(row)">编辑</el-button>
            <el-popconfirm v-if="!currentType.is_system" title="删除该字典项？" @confirm="onRemoveItem(row)">
              <template #reference>
                <el-button v-permission="'setting:edit'" link type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </PageTable>
      </template>
    </el-drawer>

    <!-- 字典项表单 -->
    <el-dialog v-model="itemVisible" :title="itemEditing ? '编辑字典项' : '新增字典项'" width="460px" append-to-body>
      <el-form :model="itemForm" label-width="90px">
        <el-form-item label="取值" required>
          <el-input v-model="itemForm.item_value" :disabled="itemEditing" placeholder="代码引用值，如 OPENAI_COMPATIBLE" />
        </el-form-item>
        <el-form-item label="显示名" required>
          <el-input v-model="itemForm.item_label" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="itemForm.sort" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item v-if="itemEditing" label="状态">
          <el-select v-model="itemForm.status" style="width: 100%">
            <el-option label="启用" value="ACTIVE" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="itemForm.remark" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="itemVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="onSubmitItem">保存</el-button>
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
  font-size: 12px;
}
.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.drawer-header + .el-alert {
  margin-bottom: 12px;
}
:deep(.el-drawer .page-table-wrapper) {
  border: none;
  box-shadow: none;
  padding: 0;
}
</style>
