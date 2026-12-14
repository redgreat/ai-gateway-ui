/** 通用分页响应 */
export interface Page<T> {
  total: number
  page: number
  size: number
  items: T[]
}

export interface Channel {
  id: string
  name: string
  protocol: string
  base_url: string
  admin_status: string
  probe_status?: string
  last_test_ok?: boolean
  last_tested_at?: string
  billing_mode?: string
  timeout_config?: { connect_ms?: number; first_token_ms?: number; idle_ms?: number }
  extra_headers?: Record<string, string>
  remark?: string
  version: number
  created_at: string
  updated_at?: string
}

export interface ChannelModel {
  id: string
  channel_id: string
  upstream_model: string
  modality: string
  capabilities?: Record<string, unknown>
  context_window?: number
  is_enabled: boolean
  version: number
  created_at: string
}

export interface ModelAlias {
  id: string
  alias: string
  modality: string
  status: string
  current_revision_id?: string
  description?: string
  version: number
  created_at: string
  updated_at?: string
  routes?: AliasRoute[]
}

export interface AliasRoute {
  id: string
  channel_model_id: string
  weight?: number
  is_enabled?: boolean
  upstream_model?: string
  channel_name?: string
}

export interface ModelRevision {
  id: string
  revision_no: number
  status: string
  candidates?: unknown
  created_at: string
  published_at?: string
}

export interface SystemInfo {
  id: string
  system_code: string
  name: string
  access_mode: string
  status: string
  required_fields?: Record<string, boolean>
  min_sdk_version?: string
  contact?: string
  remark?: string
  version: number
  created_at: string
}

export interface ApiKeyItem {
  id: string
  name: string
  key_prefix: string
  key_type: string
  owner_type: string
  bound_system_id?: string
  status: string
  expires_at?: string
  last_used_at?: string
  remark?: string
  created_at: string
}

export interface RoutingRule {
  id: string
  layer: string
  target: Record<string, string>
  target_key: string
  metric: string
  window_unit: string
  threshold: number
  action: string
  is_enabled: boolean
  version: number
  remark?: string
  created_at: string
}

export interface RoutingKill {
  id: string
  layer: string
  target: Record<string, string>
  target_key: string
  reason: string
  status: string
  expires_at?: string
  created_at: string
  lifted_at?: string
}

export interface StaffItem {
  id: string
  zr_employee_no: string
  name: string
  status: string
  created_at: string
  bindings?: StaffBinding[]
}

export interface StaffBinding {
  id: string
  provider: string
  external_id: string
  external_login: string
  last_synced_at?: string
}

export interface CallLog {
  id: number
  request_id: string
  system_code: string
  module?: string
  user_login?: string
  trace_id?: string
  key_prefix?: string
  alias: string
  upstream_model?: string
  channel_id?: string
  status: string
  error_code?: string
  prompt_tokens?: number
  completion_tokens?: number
  total_tokens?: number
  latency_ms?: number
  first_token_ms?: number
  is_stream: boolean
  retry_count?: number
  created_at: string
}

// ---- 字典 ----
export interface DictType {
  id: string;
  type_code: string;
  type_name: string;
  is_system: boolean;
  status: string;
  remark: string | null;
  version: number;
  item_count?: number;
  created_at: string;
  updated_at: string;
}

export interface DictItem {
  id: string;
  type_code: string;
  item_value: string;
  item_label: string;
  sort: number;
  status: string;
  remark: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

// ---- 系统设置 ----
export interface SettingItem {
  id: string;
  setting_key: string;
  setting_value: unknown;
  value_type: 'string' | 'number' | 'boolean' | 'json';
  setting_name: string;
  is_secret: boolean;
  configured?: boolean;
  remark: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

// ---- 概览统计 ----
export interface StatsOverview {
  hours: number
  total: number
  success: number
  failed: number
  rejected: number
  success_rate: number | null
  total_tokens: number
  avg_latency_ms: number | null
}

export interface TrendBucket {
  bucket: string
  total: number
  success: number
  failed: number
  rejected: number
  total_tokens: number
}

export interface StatsTrend {
  hours: number
  bucket_secs: number
  items: TrendBucket[]
}
