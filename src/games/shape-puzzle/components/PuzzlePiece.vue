<script setup lang="ts">
import { computed } from 'vue'
import { PIECE_COLOR_COUNT, PIECE_LINE, SELECTED_LINE } from '../constants'
import type { Shape } from '../types'

/** ピース 1 枚の絵（表示だけ）。大きさは 1 マスの大きさ（cell）で決まる */
const props = defineProps<{
  shape: Shape
  /** 1 マスの大きさ（px） */
  cell: number
  /** 色の番号（0 から） */
  colorIndex: number
  state: 'idle' | 'selected' | 'dragging'
}>()

const width = computed(() => Math.max(...props.shape.map(({ x }) => x)) * props.cell)
const height = computed(() => Math.max(...props.shape.map(({ y }) => y)) * props.cell)
const points = computed(() =>
  props.shape.map(({ x, y }) => `${x * props.cell},${y * props.cell}`).join(' '),
)
const fill = computed(() => `var(--color-shape-${(props.colorIndex % PIECE_COLOR_COUNT) + 1})`)
</script>

<template>
  <svg
    class="puzzle-piece"
    :class="`is-${state}`"
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    aria-hidden="true"
  >
    <polygon
      class="shape"
      :points="points"
      :fill="fill"
      :stroke-width="state === 'idle' ? PIECE_LINE : SELECTED_LINE"
    />
  </svg>
</template>

<style scoped>
.puzzle-piece {
  display: block;
  /* ふち線は図形の辺の真ん中に描くので、半分だけ外に出る */
  overflow: visible;
}

.shape {
  stroke: var(--color-shape-line);
  stroke-linejoin: round;
}

/* 選んだピース：太い青いふち・影・少し持ち上げる（色だけで伝えない） */
.is-selected .shape,
.is-dragging .shape {
  stroke: var(--color-shape-selected);
}

.is-selected,
.is-dragging {
  filter: drop-shadow(var(--shadow-card-lifted));
}

.is-selected {
  transform: translateY(var(--card-lift));
}
</style>
