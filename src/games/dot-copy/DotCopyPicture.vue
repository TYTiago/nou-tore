<script setup lang="ts">
import DotGridFigure from './components/DotGridFigure.vue'
import type { Figure } from './types'

/**
 * トップ画面の絵：3×3 の点と、線でつないだ三角（docs/design/game-picture.md）。
 * 線はとなりの点どうしをつなぐ決まり（normalizeSegment）なので、長い辺は 2 本に分けて書く
 */
const GRID_SIZE = 3
const TRIANGLE: Figure = [
  { from: { col: 0, row: 0 }, to: { col: 0, row: 1 } },
  { from: { col: 0, row: 1 }, to: { col: 0, row: 2 } },
  { from: { col: 0, row: 2 }, to: { col: 1, row: 2 } },
  { from: { col: 1, row: 2 }, to: { col: 2, row: 2 } },
  { from: { col: 0, row: 0 }, to: { col: 1, row: 1 } },
  { from: { col: 1, row: 1 }, to: { col: 2, row: 2 } },
]
</script>

<template>
  <DotGridFigure :size="GRID_SIZE" :lines="TRIANGLE" tone="model" label="点図形" />
</template>
