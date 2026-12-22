<script setup lang="ts">
import ItemIcon from './components/ItemIcon.vue'

/** トップ画面の絵：貼り紙の付いた箱 2 つと、これから入れるりんご（自作の SVG。docs/design/game-picture.md） */
const BOXES = [
  { x: 50, itemId: 'apple' },
  { x: 180, itemId: 'gear' },
] as const
const BOX_WIDTH = 90
const BOX_HEIGHT = 84
const BOX_TOP = 8
const LABEL_SIZE = 56
const LABEL_TOP = 24
const LABEL_ICON_SIZE = 46
const PIECE_SIZE = 72
</script>

<template>
  <svg class="item-sort-picture" viewBox="0 0 320 180">
    <g v-for="box in BOXES" :key="box.x">
      <rect class="box" :x="box.x" :y="BOX_TOP" :width="BOX_WIDTH" :height="BOX_HEIGHT" rx="3" />
      <rect
        class="label"
        :x="box.x + (BOX_WIDTH - LABEL_SIZE) / 2"
        :y="LABEL_TOP"
        :width="LABEL_SIZE"
        :height="LABEL_SIZE"
      />
      <ItemIcon
        :item-id="box.itemId"
        :x="box.x + (BOX_WIDTH - LABEL_ICON_SIZE) / 2"
        :y="LABEL_TOP + (LABEL_SIZE - LABEL_ICON_SIZE) / 2"
        :width="LABEL_ICON_SIZE"
        :height="LABEL_ICON_SIZE"
      />
    </g>
    <ItemIcon item-id="apple" x="124" y="102" :width="PIECE_SIZE" :height="PIECE_SIZE" />
  </svg>
</template>

<style scoped>
.item-sort-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 線の太さは viewBox（320 × 180）の単位 */
.box {
  fill: var(--color-sort-box-bg);
  stroke: var(--color-sort-box-border);
  stroke-width: 4;
}

.label {
  fill: var(--color-sort-label-bg);
  stroke: var(--color-sort-box-border);
  stroke-width: 1;
}
</style>
