<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import {
  ArrowDown,
  Collection,
  Connection,
  DataAnalysis,
  Document,
  Key,
  Monitor,
  Operation,
  PieChart,
  Setting,
  User,
  UserFilled,
} from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

interface MenuItem {
  path: string
  title: string
  icon: unknown
  widget?: string
}

// 侧栏分组与原型信息架构一致：概览 / 接入管理 / 应用与权限 / 监控与审计 / 系统管理
const menuGroups: { title: string; items: MenuItem[] }[] = [
  {
title: '总览',
items: [
{ path: '/dashboard', title: '概览', icon: PieChart },
],
},
  {
    title: '接入管理',
    items: [
      {
path: '/channels',
title: '渠道',
icon: Connection,
widget: 'channel:view',
},
      {
path: '/models',
title: '模型',
icon: Operation,
widget: 'model:view',
},
      {
path: '/routing',
title: '路由策略',
icon: DataAnalysis,
widget: 'routing:view',
},
    ],
  },
  {
    title: '应用与权限',
    items: [
      {
path: '/systems',
title: '系统对接',
icon: Monitor,
widget: 'system:view',
},
      {
path: '/keys',
title: 'API Key',
icon: Key,
widget: 'apikey:view',
},
    ],
  },
  {
title: '监控与审计',
items: [
{
path: '/logs',
title: '调用日志',
icon: Document,
widget: 'log:view',
},
],
},
  {
    title: '系统管理',
    items: [
      {
path: '/staff',
title: '账号',
icon: User,
widget: 'staff:view',
},
      {
path: '/roles',
title: '角色与菜单',
icon: UserFilled,
widget: 'staff:view',
},
      {
path: '/dicts',
title: '字典管理',
icon: Collection,
widget: 'setting:view',
},
      {
path: '/settings',
title: '系统设置',
icon: Setting,
widget: 'setting:view',
},
    ],
  },
];

function visibleItems(group: { items: MenuItem[] }) {
  return group.items.filter((item) => !item.widget || auth.hasPermission(item.widget));
}

const activeMenu = computed(() => {
  if (route.path.startsWith('/models')) return '/models';
  return route.path;
});

async function onCommand(command: string) {
  if (command !== 'logout') return;
  await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' });
  auth.logout();
  router.push('/login');
}
</script>

<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="logo">
        <span class="logo-mark">GW</span>
        <span class="logo-text">AI 网关管理台</span>
      </div>
      <el-menu :default-active="activeMenu" router class="menu" background-color="transparent" text-color="#cbd5e1" active-text-color="#ffffff">
        <template v-for="group in menuGroups" :key="group.title">
          <el-sub-menu v-if="visibleItems(group).length > 1" :index="group.title">
            <template #title><span>{{ group.title }}</span></template>
            <el-menu-item v-for="item in visibleItems(group)" :key="item.path" :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </el-menu-item>
          </el-sub-menu>
          <el-menu-item v-else-if="visibleItems(group).length === 1" :index="visibleItems(group)[0].path">
            <el-icon><component :is="visibleItems(group)[0].icon" /></el-icon>
            <span>{{ visibleItems(group)[0].title }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div class="breadcrumb">{{ route.meta.title || '' }}</div>
        <el-dropdown @command="onCommand">
          <span class="user-entry">
            {{ auth.staff?.name || '用户' }}
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item disabled>{{ auth.staff?.zr_employee_no }}</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout {
  height: 100vh;
}
.aside {
  background: var(--sidebar-bg);
  backdrop-filter: blur(10px);
  box-shadow: 2px 0 12px rgba(15, 23, 42, 0.12);
}
.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 16px;
  color: #fff;
  font-weight: 600;
}
.logo-mark {
  background: var(--accent);
  border-radius: var(--radius-md);
  padding: 2px 8px;
  font-size: 13px;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
}
.menu {
  border-right: none;
  padding: 8px;
}
.menu :deep(.el-menu-item) {
  border-radius: var(--radius-md);
  margin-bottom: 2px;
  height: 44px;
}
.menu :deep(.el-menu-item:hover) {
  background: var(--sidebar-hover);
}
.menu :deep(.el-menu-item.is-active) {
  background: var(--sidebar-active);
  color: var(--sidebar-active-color);
}
.menu :deep(.el-sub-menu__title) {
  border-radius: var(--radius-md);
}
.menu :deep(.el-sub-menu__title:hover) {
  background: var(--sidebar-hover);
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-light);
  background: color-mix(in srgb, var(--bg-card) 85%, transparent);
  backdrop-filter: blur(8px);
  height: var(--topbar-height);
}
.user-entry {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
}
.main {
  background: var(--bg-primary);
  padding: var(--content-padding);
}
</style>
