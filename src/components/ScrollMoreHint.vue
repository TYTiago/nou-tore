<script setup lang="ts">
import { useScrollMore } from '@/composables/useScrollMore'

/**
 * 下に続きがあるときだけ、画面の下の端にうすい影と「﹀」の形の印を出す。
 * 表示だけで押せない（下の内容をそのまま押せる）。押せるボタンに見えないよう、円・枠線・背景は付けない。
 * 印は線で描く（文字の「﹀」は端末のフォントによって出ないことがあるため）。
 * 「▼」は、ことばにするの「選んだカード」の印と区別するため使わない。
 */
const more = useScrollMore()
</script>

<template>
  <div class="scroll-more-hint" :class="{ 'is-visible': more }" aria-hidden="true">
    <span class="mark"></span>
  </div>
</template>

<style scoped>
.scroll-more-hint {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 5;
  height: var(--scroll-hint-height);
  background: linear-gradient(to top, var(--color-scroll-hint-shadow), transparent);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--duration-fast);
}

.scroll-more-hint.is-visible {
  opacity: 1;
}

/* 「﹀」の形（右と下の線を 45 度回す） */
.mark {
  position: absolute;
  right: var(--space-m);
  bottom: var(--space-s);
  width: var(--scroll-hint-mark-size);
  height: var(--scroll-hint-mark-size);
  border-right: var(--button-border-width) solid var(--color-text-sub);
  border-bottom: var(--button-border-width) solid var(--color-text-sub);
  transform: rotate(45deg);
}
</style>
