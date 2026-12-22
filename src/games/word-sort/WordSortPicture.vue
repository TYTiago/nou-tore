<script setup lang="ts">
/** トップ画面の絵：ばらばらの順の文字カード「り」「ご」「ん」（自作の SVG。docs/design/game-picture.md） */
const CARDS = [
  { x: 70, letter: 'り' },
  { x: 160, letter: 'ご' },
  { x: 250, letter: 'ん' },
] as const
const CARD_SIZE = 80
const CENTER_Y = 90
</script>

<template>
  <svg class="word-sort-picture" viewBox="0 0 320 180">
    <g v-for="card in CARDS" :key="card.x">
      <rect
        class="card"
        :x="card.x - CARD_SIZE / 2"
        :y="CENTER_Y - CARD_SIZE / 2"
        :width="CARD_SIZE"
        :height="CARD_SIZE"
        rx="12"
      />
      <text class="letter" :x="card.x" :y="CENTER_Y">{{ card.letter }}</text>
    </g>
  </svg>
</template>

<style scoped>
.word-sort-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 文字の大きさ・線の太さは viewBox（320 × 180）の単位 */
.card {
  fill: var(--color-card-bg);
  stroke: var(--color-card-border);
  stroke-width: 4;
}

.letter {
  fill: var(--color-text);
  font-size: 52px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
