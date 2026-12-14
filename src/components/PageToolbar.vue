<script setup lang="ts">
// 页头工具栏：标题/副标题 + 右侧操作 + 查询栏（filters 插槽）
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
});
</script>

<template>
  <section class="page-toolbar">
    <div class="toolbar-main">
      <div class="toolbar-left">
        <slot name="left">
          <h2 v-if="title" class="toolbar-title">{{ title }}</h2>
          <span v-if="subtitle" class="toolbar-subtitle">{{ subtitle }}</span>
        </slot>
      </div>
      <div class="toolbar-right">
        <slot name="right" />
      </div>
    </div>
    <div v-if="$slots.filters" class="toolbar-filters">
      <slot name="filters" />
    </div>
  </section>
</template>

<style scoped>
.page-toolbar {
  margin-bottom: 14px;
  padding: 14px 18px;
  background: color-mix(in srgb, var(--bg-card) 82%, transparent);
  backdrop-filter: blur(8px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
  animation: page-enter 0.24s ease both;
}
.page-toolbar:hover {
  box-shadow: var(--shadow-md);
  border-color: color-mix(in srgb, var(--accent) 18%, var(--border-color));
}

.toolbar-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px 20px;
  flex-wrap: wrap;
}

.toolbar-left {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.toolbar-title {
  margin: 0;
  font-size: var(--font-size-page-title);
  font-weight: 700;
  color: var(--text-primary);
}

.toolbar-subtitle {
  color: var(--text-muted);
  font-size: var(--font-size-list);
}

.toolbar-right {
  display: flex;
  gap: 10px;
  align-items: center;
}

.toolbar-filters {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-light);
}
.toolbar-filters:empty {
  display: none;
}

@media (max-width: 720px) {
  .toolbar-main {
    flex-direction: column;
    align-items: stretch;
  }
  .toolbar-right {
    justify-content: flex-end;
  }
}
</style>
