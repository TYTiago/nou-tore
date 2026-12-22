<script setup lang="ts">
import { FRUIT_EMOJI_SCALE, FRUIT_SIZE } from './constants'
import MazeShopIcon from './components/MazeShopIcon.vue'

/**
 * トップ画面の絵：5×3 マスの小さいめいろ。左上にくだもの、右下におみせ（docs/design/game-picture.md）。
 * 座標はマス単位（左上のマスの左上が (0, 0)）。壁は固定（上下にくねくね進む 1 本道）
 */
const COLS = 5
const ROWS = 3
const MARGIN = 0.2
const VIEW_BOX = `${-MARGIN} ${-MARGIN} ${COLS + MARGIN * 2} ${ROWS + MARGIN * 2}`
/** 中の壁（縦の線）。x の位置と、上下の端 */
const WALLS = [
  { x: 1, y1: 0, y2: 2 },
  { x: 2, y1: 1, y2: 3 },
  { x: 3, y1: 0, y2: 2 },
  { x: 4, y1: 1, y2: 3 },
] as const
const START = { x: 0.5, y: 0.5 }
const GOAL = { x: COLS - 0.5, y: ROWS - 0.5 }
const SHOP_SIZE = 0.9
const FRUIT = '🍎'
</script>

<template>
  <svg class="maze-picture" :viewBox="VIEW_BOX">
    <rect class="frame" x="0" y="0" :width="COLS" :height="ROWS" />
    <line
      v-for="wall in WALLS"
      :key="wall.x"
      class="wall"
      :x1="wall.x"
      :y1="wall.y1"
      :x2="wall.x"
      :y2="wall.y2"
    />
    <circle class="fruit-bg" :cx="START.x" :cy="START.y" :r="FRUIT_SIZE / 2" />
    <text class="fruit" :x="START.x" :y="START.y" :font-size="FRUIT_SIZE * FRUIT_EMOJI_SCALE">
      {{ FRUIT }}
    </text>
    <MazeShopIcon :x="GOAL.x" :y="GOAL.y" :size="SHOP_SIZE" />
  </svg>
</template>

<style scoped>
.maze-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 線の太さはマス単位 */
.frame,
.wall {
  fill: none;
  stroke: var(--color-maze-wall);
  stroke-width: 0.08;
  stroke-linecap: round;
}

.frame {
  fill: var(--color-surface);
}

.fruit-bg {
  fill: var(--color-maze-fruit-bg);
  stroke: var(--color-maze-fruit-border);
  stroke-width: 0.06;
}

.fruit {
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
