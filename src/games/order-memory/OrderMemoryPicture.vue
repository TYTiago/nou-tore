<script setup lang="ts">
/** トップ画面の絵：3×3 のマスのうち、真ん中の上のマスだけが光っている（自作の SVG。docs/design/game-picture.md） */
const GRID_SIZE = 3
const CELL_SIZE = 48
const CELL_GAP = 10
const LIT_INDEX = 1
const GRID_EXTENT = GRID_SIZE * CELL_SIZE + (GRID_SIZE - 1) * CELL_GAP
const LEFT = (320 - GRID_EXTENT) / 2
const TOP = (180 - GRID_EXTENT) / 2

const cells = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => ({
  index: i,
  x: LEFT + (i % GRID_SIZE) * (CELL_SIZE + CELL_GAP),
  y: TOP + Math.floor(i / GRID_SIZE) * (CELL_SIZE + CELL_GAP),
  lit: i === LIT_INDEX,
}))
</script>

<template>
  <svg class="order-memory-picture" viewBox="0 0 320 180">
    <rect
      v-for="cell in cells"
      :key="cell.index"
      class="cell"
      :class="{ 'cell--lit': cell.lit }"
      :x="cell.x"
      :y="cell.y"
      :width="CELL_SIZE"
      :height="CELL_SIZE"
      rx="6"
    />
  </svg>
</template>

<style scoped>
.order-memory-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 線の太さは viewBox（320 × 180）の単位 */
.cell {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 3;
}

/* 光るマスは色に加えて太い枠でも区別する */
.cell--lit {
  fill: var(--order-memory-lit-bg);
  stroke: var(--color-text);
  stroke-width: 5;
}
</style>
