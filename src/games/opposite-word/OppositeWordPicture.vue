<script setup lang="ts">
/** トップ画面の絵：反対のことばのカード 2 枚と矢印（自作の SVG。docs/design/game-picture.md） */
const CARDS = [
  { x: 74, text: '大' },
  { x: 246, text: '小' },
] as const
const CARD_SIZE = 112
const CENTER_Y = 90
</script>

<template>
  <svg class="opposite-word-picture" viewBox="0 0 320 180">
    <g v-for="card in CARDS" :key="card.text">
      <rect
        class="card"
        :x="card.x - CARD_SIZE / 2"
        :y="CENTER_Y - CARD_SIZE / 2"
        :width="CARD_SIZE"
        :height="CARD_SIZE"
        rx="12"
      />
      <text class="word" :x="card.x" :y="CENTER_Y">{{ card.text }}</text>
    </g>
    <path class="arrow" d="M141 90H179M150 79L139 90L150 101M170 79L181 90L170 101" />
  </svg>
</template>

<style scoped>
.opposite-word-picture {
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

.word {
  fill: var(--color-text);
  font-size: 76px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}

.arrow {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
