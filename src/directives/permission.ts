import type { Directive } from 'vue';
import { useAuthStore } from '@/stores/auth';

/** v-permission="'channel:edit'" —— 无权限时移除元素。后端仍独立校验，这里只做显隐 */
export const permission: Directive<HTMLElement, string> = {
  mounted(el, binding) {
    const auth = useAuthStore();
    if (binding.value && !auth.hasPermission(binding.value)) {
      el.parentNode?.removeChild(el);
    }
  },
};
