import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/index.vue'),
      meta: { public: true, title: '登录' },
    },
    {
      path: '/',
      component: () => import('@/layouts/index.vue'),
      redirect: '/dashboard',
      children: [
        {
path: 'dashboard',
name: 'dashboard',
component: () => import('@/views/dashboard/index.vue'),
meta: { title: '概览' },
},
        {
path: 'channels',
name: 'channels',
component: () => import('@/views/channels/index.vue'),
meta: { title: '渠道', widget: 'channel:view' },
},
        {
path: 'models',
name: 'models',
component: () => import('@/views/models/index.vue'),
meta: { title: '模型', widget: 'model:view' },
},
        {
path: 'models/:id',
name: 'model-detail',
component: () => import('@/views/models/detail.vue'),
meta: { title: '模型详情', widget: 'model:view' },
},
        {
path: 'routing',
name: 'routing',
component: () => import('@/views/routing/index.vue'),
meta: { title: '路由策略', widget: 'routing:view' },
},
        {
path: 'systems',
name: 'systems',
component: () => import('@/views/systems/index.vue'),
meta: { title: '系统对接', widget: 'system:view' },
},
        {
path: 'keys',
name: 'keys',
component: () => import('@/views/api-keys/index.vue'),
meta: { title: 'API Key', widget: 'apikey:view' },
},
        {
path: 'logs',
name: 'logs',
component: () => import('@/views/call-logs/index.vue'),
meta: { title: '调用日志', widget: 'log:view' },
},
        {
path: 'staff',
name: 'staff',
component: () => import('@/views/accounts/index.vue'),
meta: { title: '账号', widget: 'staff:view' },
},
        {
path: 'roles',
name: 'roles',
component: () => import('@/views/roles/index.vue'),
meta: { title: '角色与菜单', widget: 'staff:view' },
},
        {
path: 'dicts',
name: 'dicts',
component: () => import('@/views/dicts/index.vue'),
meta: { title: '字典管理', widget: 'setting:view' },
},
        {
path: 'settings',
name: 'settings',
component: () => import('@/views/settings/index.vue'),
meta: { title: '系统设置', widget: 'setting:view' },
},
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.public) return true;
  if (!auth.isLoggedIn) {
    return {
path: '/login',
query: { redirect: to.fullPath },
};
  }
  const widget = to.meta.widget as string | undefined;
  if (widget && !auth.hasPermission(widget)) {
    return { path: '/dashboard' };
  }
  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title
? `${to.meta.title} · AI 网关管理台`
: 'AI 网关管理台';
});

export default router;
