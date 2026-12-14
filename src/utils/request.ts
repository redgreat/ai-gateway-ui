import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';
import { useAuthStore } from '@/stores/auth';
import router from '@/router';

/** 网关错误封套 {error: {code, message, details, request_id}} 的规范化结果 */
export interface ApiFail {
  code: string
  message: string
  details?: Record<string, unknown>
  requestId?: string
  status: number
}

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 30000,
});

request.interceptors.request.use((config) => {
  const auth = useAuthStore();
  if (auth.accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

export function normalizeError(error: unknown): ApiFail {
  const err = error as AxiosError<{ error?: { code?: string; message?: string; details?: Record<string, unknown>; request_id?: string } }>;
  const status = err.response?.status ?? 0;
  const body = err.response?.data?.error;
  return {
    code: body?.code || 'NETWORK_ERROR',
    message: body?.message || (status
? `请求失败（${status}）`
: '网络异常，请稍后重试'),
    details: body?.details,
    requestId: body?.request_id || (err.response?.headers?.['x-request-id'] as string | undefined),
    status,
  };
}

let refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const auth = useAuthStore();
  if (!auth.refreshToken) return false;
  try {
    await auth.refresh();
    return true;
  } catch {
    return false;
  }
}

request.interceptors.response.use(
  (resp) => resp,
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const status = error.response?.status;
    const auth = useAuthStore();

    // 401 且非登录/刷新请求：刷新一次并重放，失败则登出回登录页
    if (status === 401 && config && !config._retried && !config.url?.includes('/user/login') && !config.url?.includes('/user/refreshToken')) {
      config._retried = true;
      refreshing = refreshing ?? tryRefresh().finally(() => {
        refreshing = null;
      });
      const ok = await refreshing;
      if (ok) {
        config.headers.Authorization = `Bearer ${auth.accessToken}`;
        return request(config);
      }
      auth.logout();
      router.push({
path: '/login',
query: { redirect: router.currentRoute.value.fullPath },
});
    }
    return Promise.reject(normalizeError(error));
  },
);

export default request;
