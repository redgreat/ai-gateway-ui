import request from '@/utils/request';
import type {
  ApiKeyItem,
  CallLog,
  Channel,
  ChannelModel,
  DictItem,
  DictType,
  ModelAlias,
  ModelRevision,
  Page,
  RoutingKill,
  RoutingRule,
  SettingItem,
  StaffItem,
  StatsOverview,
  StatsTrend,
  SystemInfo,
} from './types';

export * from './types';

// ---- 渠道 ----
export const channelsApi = {
  list: (params: Record<string, unknown>) => request.get<Page<Channel>>('/api/v1/admin/channels', { params }),
  create: (body: Record<string, unknown>) => request.post<Channel>('/api/v1/admin/channels', body),
  detail: (id: string) => request.get<Channel>(`/api/v1/admin/channels/${id}`),
  update: (id: string, body: Record<string, unknown>) => request.put<Channel>(`/api/v1/admin/channels/${id}`, body),
  test: (id: string) => request.post<{ ok: boolean; latency_ms?: number; error?: string }>(`/api/v1/admin/channels/${id}/test`),
  activate: (id: string, version: number) => request.post(`/api/v1/admin/channels/${id}/activate`, { version }),
  disable: (id: string, version: number) => request.post(`/api/v1/admin/channels/${id}/disable`, { version }),
  listModels: (id: string) => request.get<{ items: ChannelModel[] }>(`/api/v1/admin/channels/${id}/models`),
  addModel: (id: string, body: Record<string, unknown>) => request.post<ChannelModel>(`/api/v1/admin/channels/${id}/models`, body),
  updateModel: (modelId: string, body: Record<string, unknown>) =>
    request.put(`/api/v1/admin/channels/channel-models/${modelId}`, body),
  removeModel: (modelId: string) => request.delete(`/api/v1/admin/channels/channel-models/${modelId}`),
};

// ---- 模型别名 ----
export const modelsApi = {
  list: (params: Record<string, unknown>) => request.get<Page<ModelAlias>>('/api/v1/admin/model-aliases', { params }),
  create: (body: Record<string, unknown>) => request.post<ModelAlias>('/api/v1/admin/model-aliases', body),
  detail: (id: string) => request.get<ModelAlias>(`/api/v1/admin/model-aliases/${id}`),
  update: (id: string, body: Record<string, unknown>) => request.put<ModelAlias>(`/api/v1/admin/model-aliases/${id}`, body),
  publish: (id: string, version: number) => request.post(`/api/v1/admin/model-aliases/${id}/publish`, { version }),
  disable: (id: string, version: number) => request.post(`/api/v1/admin/model-aliases/${id}/disable`, { version }),
  rollback: (id: string, revisionId: string) => request.post(`/api/v1/admin/model-aliases/${id}/rollback`, { revision_id: revisionId }),
  revisions: (id: string) => request.get<{ items: ModelRevision[] }>(`/api/v1/admin/model-aliases/${id}/revisions`),
  addRoute: (id: string, body: Record<string, unknown>) => request.post(`/api/v1/admin/model-aliases/${id}/routes`, body),
  updateRoute: (routeId: string, body: Record<string, unknown>) =>
    request.put(`/api/v1/admin/model-aliases/routes/${routeId}`, body),
  removeRoute: (routeId: string) => request.delete(`/api/v1/admin/model-aliases/routes/${routeId}`),
};

// ---- 系统对接 ----
export const systemsApi = {
  list: (params: Record<string, unknown>) => request.get<Page<SystemInfo>>('/api/v1/admin/systems', { params }),
  create: (body: Record<string, unknown>) => request.post<SystemInfo>('/api/v1/admin/systems', body),
  detail: (id: string) => request.get<SystemInfo>(`/api/v1/admin/systems/${id}`),
  update: (id: string, body: Record<string, unknown>) => request.put<SystemInfo>(`/api/v1/admin/systems/${id}`, body),
  enable: (id: string, version: number) => request.post(`/api/v1/admin/systems/${id}/enable`, { version }),
  disable: (id: string, version: number) => request.post(`/api/v1/admin/systems/${id}/disable`, { version }),
  modules: (params?: Record<string, unknown>) => request.get('/api/v1/admin/systems/modules', { params }),
};

// ---- API Key ----
export const keysApi = {
  list: (params: Record<string, unknown>) => request.get<Page<ApiKeyItem>>('/api/v1/admin/api-keys', { params }),
  create: (body: Record<string, unknown>) => request.post<ApiKeyItem & { plaintext?: string }>('/api/v1/admin/api-keys', body),
  detail: (id: string) => request.get<ApiKeyItem>(`/api/v1/admin/api-keys/${id}`),
  disable: (id: string) => request.post(`/api/v1/admin/api-keys/${id}/disable`),
  enable: (id: string) => request.post(`/api/v1/admin/api-keys/${id}/enable`),
};

// ---- 路由策略 ----
export const routingApi = {
  listRules: (params: Record<string, unknown>) => request.get<Page<RoutingRule>>('/api/v1/admin/routing-rules', { params }),
  createRule: (body: Record<string, unknown>) => request.post<RoutingRule>('/api/v1/admin/routing-rules', body),
  updateRule: (id: string, body: Record<string, unknown>) => request.put<RoutingRule>(`/api/v1/admin/routing-rules/${id}`, body),
  removeRule: (id: string) => request.delete(`/api/v1/admin/routing-rules/${id}`),
  listKills: (params: Record<string, unknown>) => request.get<Page<RoutingKill>>('/api/v1/admin/routing-kills', { params }),
  createKill: (body: Record<string, unknown>) => request.post<RoutingKill>('/api/v1/admin/routing-kills', body),
  liftKill: (id: string) => request.post(`/api/v1/admin/routing-kills/${id}/lift`),
};

// ---- 账号 ----
export const staffApi = {
  list: (params: Record<string, unknown>) => request.get<Page<StaffItem>>('/api/v1/admin/staff', { params }),
  detail: (id: string) => request.get<StaffItem>(`/api/v1/admin/staff/${id}`),
  enable: (id: string) => request.post(`/api/v1/admin/staff/${id}/enable`),
  disable: (id: string) => request.post(`/api/v1/admin/staff/${id}/disable`),
};

// ---- 调用日志 ----
export const logsApi = {
  list: (params: Record<string, unknown>) => request.get<Page<CallLog>>('/api/v1/admin/call-logs', { params }),
  detail: (requestId: string) => request.get<CallLog>(`/api/v1/admin/call-logs/${requestId}`),
};

// ---- 字典 ----
export const dictApi = {
  listTypes: (params: Record<string, unknown>) => request.get<Page<DictType>>('/api/v1/admin/dict-types', { params }),
  createType: (body: Record<string, unknown>) => request.post<DictType>('/api/v1/admin/dict-types', body),
  updateType: (code: string, body: Record<string, unknown>) => request.put<DictType>(`/api/v1/admin/dict-types/${code}`, body),
  listItems: (code: string) => request.get<{ items: DictItem[] }>(`/api/v1/admin/dict-types/${code}/items`),
  enabledItems: (code: string) => request.get<{ items: DictItem[] }>('/api/v1/admin/dict-items/enabled', {
params: { type_code: code },
}),
  createItem: (code: string, body: Record<string, unknown>) => request.post<DictItem>(`/api/v1/admin/dict-types/${code}/items`, body),
  updateItem: (id: string, body: Record<string, unknown>) => request.put<DictItem>(`/api/v1/admin/dict-items/${id}`, body),
  removeItem: (id: string) => request.delete(`/api/v1/admin/dict-items/${id}`),
};

// ---- 系统设置 ----
export const settingsApi = {
  list: () => request.get<{ total: number; items: SettingItem[] }>('/api/v1/admin/settings'),
  create: (body: Record<string, unknown>) => request.post<SettingItem>('/api/v1/admin/settings', body),
  update: (key: string, value: string) => request.put<SettingItem>(`/api/v1/admin/settings/${key}`, { value }),
};

// ---- 概览统计 ----
export const statsApi = {
  overview: (hours = 24) => request.get<StatsOverview>('/api/v1/admin/stats/overview', {
params: { hours },
}),
  trend: (hours = 1, bucketSecs = 300) =>
    request.get<StatsTrend>('/api/v1/admin/stats/trend', {
params: { hours, bucket_secs: bucketSecs },
}),
};
