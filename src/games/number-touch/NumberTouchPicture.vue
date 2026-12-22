<script setup lang="ts">
/** トップ画面の絵：ばらばらに置いた 1・2・3 の丸（自作の SVG。docs/design/game-picture.md） */
const NUMBERS = [
  { value: 1, x: 160, y: 50 },
  { value: 2, x: 252, y: 124 },
  { value: 3, x: 68, y: 120 },
] as const
const CIRCLE_RADIUS = 34
</script>

<template>
  <svg class="number-touch-picture" viewBox="0 0 320 180">
    <g v-for="number in NUMBERS" :key="number.value">
      <circle class="circle" :cx="number.x" :cy="number.y" :r="CIRCLE_RADIUS" />
      <text class="number" :x="number.x" :y="number.y">{{ number.value }}</text>
    </g>
  </svg>
</template>

<style scoped>
.number-touch-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 文字の大きさ・線の太さは viewBox（320 × 180）の単位 */
.circle {
  fill: var(--color-surface);
  stroke: var(--color-primary);
  stroke-width: 5;
}

.number {
  fill: var(--color-text);
  font-size: 44px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
