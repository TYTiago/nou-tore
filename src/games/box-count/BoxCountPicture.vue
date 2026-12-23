<script setup lang="ts">
import { boxFaces, drawOrder, listBoxes, type Polygon } from './geometry'
import type { StackHeights } from './types'

/** トップ画面の絵：積み重なった箱（自作の SVG。docs/design/game-picture.md） */
const HEIGHTS: StackHeights = [
  [1, 1, 0],
  [2, 1, 1],
]
/** 箱の 1 辺の長さと、左手前の角の位置（viewBox の単位） */
const BOX_SIZE = 54
const ORIGIN = { x: 56, y: 167 }

const boxes = drawOrder(listBoxes(HEIGHTS)).map(boxFaces)

const pointsOf = (polygon: Polygon) =>
  polygon.map((p) => `${ORIGIN.x + p.x * BOX_SIZE},${ORIGIN.y + p.y * BOX_SIZE}`).join(' ')
</script>

<template>
  <svg class="box-count-picture" viewBox="0 0 320 180">
    <g v-for="(faces, i) in boxes" :key="i">
      <polygon class="front" :points="pointsOf(faces.front)" />
      <polygon class="side" :points="pointsOf(faces.right)" />
      <polygon class="top" :points="pointsOf(faces.top)" />
    </g>
  </svg>
</template>

<style scoped>
.box-count-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 線の太さは viewBox（320 × 180）の単位 */
.box-count-picture polygon {
  stroke: var(--color-box-edge);
  stroke-width: 4;
  stroke-linejoin: round;
}

.front {
  fill: var(--color-box-front);
}

.side {
  fill: var(--color-box-side);
}

.top {
  fill: var(--color-box-top);
}
</style>
