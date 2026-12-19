<script setup lang="ts">
import { useRouter, type RouteLocationRaw } from 'vue-router'
import BigButton from './BigButton.vue'
import GuideMessage from './GuideMessage.vue'

/**
 * 問題画面以外の共通レイアウト。
 * 上：もどるボタン・タイトル・右端の操作（actions スロット）→ 中央：内容 → 下：案内表示
 */
const props = defineProps<{
  title: string
  guide: string
  /** 指定すると左上に「もどる」ボタンを出す */
  backTo?: RouteLocationRaw
  backLabel?: string
}>()

const router = useRouter()

function goBack(): void {
  if (props.backTo) void router.push(props.backTo)
}
</script>

<template>
  <div class="page-layout">
    <header class="header">
      <BigButton v-if="backTo" variant="secondary" class="back" @press="goBack">
        <span><span aria-hidden="true">◀ </span>{{ backLabel ?? 'もどる' }}</span>
      </BigButton>
      <h1 class="title">{{ title }}</h1>
      <slot name="actions" />
    </header>

    <main class="content">
      <slot />
    </main>

    <GuideMessage :message="guide" />
  </div>
</template>

<style scoped>
.page-layout {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: var(--space-m);
  height: 100%;
  padding: var(--space-page-y) var(--space-page-x);
}

.header {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  min-height: var(--button-min-height);
}

.back {
  flex-shrink: 0;
  min-width: auto;
}

.title {
  flex: 1;
  font-size: var(--font-size-heading);
  line-height: 1.3;
}

.content {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
</style>
