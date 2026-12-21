<script setup lang="ts">
import { computed } from 'vue'
import { BOARD_MARGIN, DOT_RADIUS, LINE_WIDTH } from '../constants'
import { boardExtent, segmentKey } from '../logic'
import type { Dot, Figure } from '../types'

/**
 * 点と線を SVG で描く（表示だけ）。お手本の盤と描く盤の両方で使う。
 * 座標は点の座標（点 (col, row) が (col, row)）。default スロットの中身は SVG の上に重ねて描く。
 */
const props = defineProps<{
  /** 1 辺の点の数 */
  size: number
  lines: Figure
  /** model：お手本の線の色／drawn：描いた線の色 */
  tone: 'model' | 'drawn'
  /** 読み上げ用の名前 */
  label: string
}>()

const viewBox = computed(() => {
  const extent = boardExtent(props.size)
  return `${-BOARD_MARGIN} ${-BOARD_MARGIN} ${extent} ${extent}`
})

const dots = computed<Dot[]>(() =>
  Array.from({ length: props.size * props.size }, (_, i) => ({
    col: i % props.size,
    row: Math.floor(i / props.size),
  })),
)
</script>

<template>
  <svg class="dot-grid-figure" :viewBox="viewBox" role="img" :aria-label="label">
    <line
      v-for="line in lines"
      :key="segmentKey(line)"
      class="line"
      :class="`line--${tone}`"
      :x1="line.from.col"
      :y1="line.from.row"
      :x2="line.to.col"
      :y2="line.to.row"
      :stroke-width="LINE_WIDTH"
    />
    <circle
      v-for="dot in dots"
      :key="`${dot.col}-${dot.row}`"
      class="dot"
      :cx="dot.col"
      :cy="dot.row"
      :r="DOT_RADIUS"
    />
    <slot />
  </svg>
</template>

<style scoped>
.dot-grid-figure {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.line {
  stroke-linecap: round;
  pointer-events: none;
}

.line--model {
  stroke: var(--color-dot-copy-model-line);
}

.line--drawn {
  stroke: var(--color-dot-copy-drawn-line);
}

.dot {
  fill: var(--color-dot-copy-dot);
  pointer-events: none;
}
</style>
