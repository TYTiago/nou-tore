<script setup lang="ts">
/** トップ画面の絵：ことばのカード 4 枚（自作の SVG。docs/design/game-picture.md） */
const CARDS = [
  { x: 84, y: 49, text: 'もも' },
  { x: 236, y: 49, text: 'みかん' },
  { x: 84, y: 131, text: 'ふで' },
  { x: 236, y: 131, text: 'ぶどう' },
] as const
const CARD_WIDTH = 140
const CARD_HEIGHT = 70
</script>

<template>
  <svg class="odd-one-out-picture" viewBox="0 0 320 180">
    <g v-for="card in CARDS" :key="card.text">
      <rect
        class="card"
        :x="card.x - CARD_WIDTH / 2"
        :y="card.y - CARD_HEIGHT / 2"
        :width="CARD_WIDTH"
        :height="CARD_HEIGHT"
        rx="12"
      />
      <text class="word" :x="card.x" :y="card.y">{{ card.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
.odd-one-out-picture {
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
  font-size: 38px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
