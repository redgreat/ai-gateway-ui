<script setup lang="ts">
import { computed } from 'vue';
import { PageCard, PageToolbar } from '@/components';
import { useAuthStore } from '@/stores/auth';
import type { MenuNode } from '@/stores/auth';

const auth = useAuthStore();

interface TreeNode {
  id: string
  label: string
  widget?: string
  children?: TreeNode[]
}

function toTree(node: unknown, path: string): TreeNode[] {
  if (!Array.isArray(node)) return [];
  return node.map((item, index) => {
    const menu = item as MenuNode;
    const id = `${path}-${index}`;
    const label = String(menu.name || menu.title || menu.code || `菜单${index + 1}`);
    const widget = typeof menu.widget === 'string'
? menu.widget
: undefined;
    const children = Array.isArray(menu.children)
? toTree(menu.children, id)
: undefined;
    return { id, label, widget, children };
  });
}

const menuTree = computed<TreeNode[]>(() => {
  const menus = auth.menus as { data?: unknown; menus?: unknown } | null;
  const list = Array.isArray(menus)
? menus
: menus?.data || menus?.menus || [];
  return toTree(list, 'root');
});
</script>

<template>
  <div>
    <PageToolbar title="角色与菜单" subtitle="UCS 下发的菜单树与按钮权限" />
    <el-alert type="info" :closable="false" style="margin-bottom: 12px"
      title="角色与菜单由用户中心（UCS）下发。本页展示当前账号可见的菜单树与按钮权限；调整角色请到用户中心操作。" />
    <PageCard>
      <template v-if="menuTree.length">
        <el-tree :data="menuTree" node-key="id" default-expand-all :props="{ label: 'label', children: 'children' }">
          <template #default="{ data }">
            <span class="tree-node">
              <span>{{ data.label }}</span>
              <el-tag v-if="data.widget" size="small" effect="plain" type="info" class="widget-tag">{{ data.widget }}</el-tag>
            </span>
          </template>
        </el-tree>
      </template>
      <el-empty v-else description="登录后从用户中心代拉的菜单为空（本应用可能尚未在 UCS 注册菜单）" />

      <div v-if="auth.widgets.length" class="widgets-section">
        <div class="section-title">我的按钮权限（{{ auth.widgets.length }}）</div>
        <el-tag v-for="w in auth.widgets" :key="w" size="small" effect="plain" style="margin: 0 6px 6px 0">{{ w }}</el-tag>
      </div>
    </PageCard>
  </div>
</template>

<style scoped>
.tree-node {
  display: flex;
  align-items: center;
  gap: 8px;
}
.widget-tag {
  font-size: 11px;
}
.widgets-section {
  margin-top: 24px;
}
.section-title {
  font-weight: 600;
  margin-bottom: 10px;
}
</style>
