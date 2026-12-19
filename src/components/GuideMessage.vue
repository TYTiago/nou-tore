<script setup lang="ts">
/** 案内表示。各画面の下に常に表示し、次に何をすればよいかを伝える */
defineProps<{ message: string }>()
</script>

<template>
  <p class="guide-message" role="status" aria-live="polite">
    <span class="mark" aria-hidden="true">▶</span>
    <span>{{ message }}</span>
  </p>
</template>

<style scoped>
.guide-message {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  padding: var(--space-xs) var(--space-m);
  background: var(--color-guide-bg);
  border: var(--button-border-width) solid var(--color-guide-border);
  border-radius: var(--button-radius);
  color: var(--color-on-guide);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
}

.mark {
  flex-shrink: 0;
}
</style>
