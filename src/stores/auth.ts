import { defineStore } from 'pinia';
import axios from 'axios';

export interface StaffInfo {
  id: string
  zr_employee_no: string
  name: string
  status: string
}

export interface MenuNode {
  code?: string
  name?: string
  title?: string
  path?: string
  icon?: string
  widget?: string
  widgets?: string[]
  children?: MenuNode[]
  [key: string]: unknown
}

interface LoginResponse {
  access_token: string
  refresh_token: string
  expires_in?: number
  staff: StaffInfo
  menus?: unknown
}

// 规范 §4.7：access token 放内存 + sessionStorage；refresh 一期同样存 sessionStorage（迁 GitLab 前按 Q3 结论再调）
const TOKEN_KEY = 'aigw.access_token';
const REFRESH_KEY = 'aigw.refresh_token';
const STAFF_KEY = 'aigw.staff';
const WIDGETS_KEY = 'aigw.widgets';
const storage = sessionStorage;

function collectWidgets(node: unknown, out: Set<string>): void {
  if (Array.isArray(node)) {
    node.forEach((item) => collectWidgets(item, out));
    return;
  }
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    for (const key of ['widget', 'code', 'permission']) {
      const value = obj[key];
      if (typeof value === 'string' && value.includes(':')) out.add(value);
    }
    if (Array.isArray(obj.widgets)) obj.widgets.forEach((w) => typeof w === 'string' && out.add(w));
    if (Array.isArray(obj.buttons)) obj.buttons.forEach((w) => typeof w === 'string' && out.add(w));
    for (const key of ['children', 'menus', 'data', 'items']) {
      if (obj[key]) collectWidgets(obj[key], out);
    }
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: storage.getItem(TOKEN_KEY) || '',
    refreshToken: storage.getItem(REFRESH_KEY) || '',
    staff: JSON.parse(storage.getItem(STAFF_KEY) || 'null') as StaffInfo | null,
    widgets: JSON.parse(storage.getItem(WIDGETS_KEY) || '[]') as string[],
    menus: null as unknown,
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.accessToken),
    widgetSet: (state) => new Set(state.widgets),
  },
  actions: {
    hasPermission(widget: string): boolean {
      // 未配置任何 widget（UCS 未注册/菜单为空）时不阻塞页面按钮，后端仍独立校验
      if (this.widgets.length === 0) return true;
      return this.widgetSet.has(widget);
    },

    async login(username: string, password: string) {
      const { data } = await axios.post<LoginResponse>('/api/v1/user/login', { username, password });
      this.accessToken = data.access_token;
      this.refreshToken = data.refresh_token || '';
      this.staff = data.staff;
      this.menus = data.menus ?? null;
      const widgets = new Set<string>();
      collectWidgets(data.menus, widgets);
      this.widgets = [...widgets];
      storage.setItem(TOKEN_KEY, this.accessToken);
      storage.setItem(REFRESH_KEY, this.refreshToken);
      storage.setItem(STAFF_KEY, JSON.stringify(this.staff));
      storage.setItem(WIDGETS_KEY, JSON.stringify(this.widgets));
    },

    async refresh() {
      const { data } = await axios.post<{ access_token: string; refresh_token?: string }>(
        '/api/v1/user/refreshToken',
        { refresh_token: this.refreshToken },
      );
      this.accessToken = data.access_token;
      if (data.refresh_token) this.refreshToken = data.refresh_token;
      storage.setItem(TOKEN_KEY, this.accessToken);
      storage.setItem(REFRESH_KEY, this.refreshToken);
    },

    async fetchMenus() {
      const { data } = await axios.get('/api/v1/user/menus');
      this.menus = data?.data ?? data;
      const widgets = new Set<string>();
      collectWidgets(this.menus, widgets);
      if (widgets.size > 0) {
        this.widgets = [...widgets];
        storage.setItem(WIDGETS_KEY, JSON.stringify(this.widgets));
      }
    },

    logout() {
      this.accessToken = '';
      this.refreshToken = '';
      this.staff = null;
      this.widgets = [];
      this.menus = null;
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(REFRESH_KEY);
      storage.removeItem(STAFF_KEY);
      storage.removeItem(WIDGETS_KEY);
    },
  },
});
