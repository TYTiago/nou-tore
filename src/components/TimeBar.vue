<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { steppedRatio } from '@/utils/playTime'

/**
 * 残り時間の帯。時間とともに短くなるだけで、数字・点滅・色の変化・読み上げはしない（急かさないため）。
 * 動きを減らす設定の端末では、10% きざみで短くする。
 */
const props = defineProps<{
  /** 残り時間の割合（1 → 0） */
  ratio: number
}>()

const reducesMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const shownRatio = computed(() => (reducesMotion.value ? steppedRatio(props.ratio) : props.ratio))
</script>

<template>
  <div class="bar" aria-hidden="true">
    <div class="rest" :style="{ transform: `scaleX(${shownRatio})` }"></div>
  </div>
</template>

<style scoped>
.bar {
  overflow: hidden;
  height: var(--time-bar-height);
  /* ふちは外側に描き、低い画面でも帯の太さを減らさない */
  box-shadow: 0 0 0 1px var(--color-border);
  border-radius: var(--time-bar-height);
  background: var(--color-time-bar-track);
  pointer-events: none;
}

.rest {
  height: 100%;
  background: var(--color-time-bar);
  transform-origin: left;
  transition: transform var(--duration-time-bar) linear;
}

@media (prefers-reduced-motion: reduce) {
  .rest {
    transition: none;
  }
}
</style>
