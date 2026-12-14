<script setup lang="ts">
// 公共卡片容器：圆角 + 阴影 + hover 微交互
</script>

<template>
  <div class="page-card">
    <slot />
  </div>
</template>

<style scoped>
.page-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  border: 1px solid var(--border-color);
  overflow: hidden;
  transition: border-color 0.22s ease, box-shadow 0.22s ease;
  animation: page-enter 0.26s ease both;
  padding: 16px 18px;
}
.page-card:hover {
  border-color: color-mix(in srgb, var(--accent) 22%, var(--border-color));
  box-shadow: var(--shadow-lg);
}
</style>
