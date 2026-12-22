<script setup lang="ts">
import { computed } from 'vue'
import { ITEM_SHAPES } from '../itemShapes'
import type { ItemId } from '../types'

/**
 * 品物の絵（自作の SVG）。大きさは使う側が決める（ほかの SVG の中にも置けるように）。
 * 名前は必ず近くに文字で出すので、絵は読み上げない
 */
const props = defineProps<{ itemId: ItemId }>()

const paths = computed(() =>
  ITEM_SHAPES[props.itemId].map(({ d, fill }) => ({
    d,
    style: { fill: fill ? `var(--color-item-${fill})` : 'none' },
  })),
)
</script>

<template>
  <svg class="item-icon" viewBox="0 0 100 100" aria-hidden="true">
    <path v-for="(path, index) in paths" :key="index" :d="path.d" :style="path.style" />
  </svg>
</template>

<style scoped>
/* 線の太さは viewBox（100 × 100）の単位 */
.item-icon {
  stroke: var(--color-text);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
