import { ref } from 'vue';
import type { Ref } from 'vue';
import { dictApi } from '@/api';
import type { DictItem } from '@/api';

/**
 * 字典下拉数据源：按 type_code 拉取启用项并模块级缓存。
 * 字典即枚举文档（DBFirst）——页面下拉不再硬编码，运营改字典即时生效。
 */

const cache = new Map<string, Ref<DictItem[]>>();
const pending = new Map<string, Promise<void>>();

async function fetchType(typeCode: string, target: Ref<DictItem[]>): Promise<void> {
  try {
    const { data } = await dictApi.enabledItems(typeCode);
    target.value = data.items ?? [];
  } catch {
    target.value = []; // 无权限/网络异常时降级为空下拉，不阻塞页面
  }
}

export function useDict(typeCode: string) {
  let items = cache.get(typeCode);
  if (!items) {
    items = ref<DictItem[]>([]);
    cache.set(typeCode, items);
  }
  if (!pending.has(typeCode) && items.value.length === 0) {
    pending.set(
      typeCode,
      fetchType(typeCode, items).finally(() => pending.delete(typeCode)),
    );
  }
  return items;
}

/** 值 → 标签映射（表格列展示用） */
export function dictLabel(items: Ref<DictItem[]>, value: string | undefined): string {
  if (!value) return '-';
  return items.value.find((i) => i.item_value === value)?.item_label ?? value;
}

/** 清空缓存（字典管理页保存后调用，下次进入页面重新拉取） */
export function invalidateDicts() {
  cache.clear();
}
