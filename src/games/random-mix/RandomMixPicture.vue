<script setup lang="ts">
/**
 * トップ画面の絵：少しずつ傾けて重ねたカード 3 枚「＋」「？」「あ」（自作の SVG。docs/design/game-picture.md）。
 * まん中のカードをいちばん上に描く
 */
const CARDS = [
  { text: '＋', x: 82, y: 96, angle: -12, front: false },
  { text: 'あ', x: 238, y: 96, angle: 12, front: false },
  { text: '？', x: 160, y: 88, angle: 0, front: true },
] as const
const CARD_WIDTH = 92
const CARD_HEIGHT = 124
</script>

<template>
  <svg class="random-mix-picture" viewBox="0 0 320 180">
    <g
      v-for="card in CARDS"
      :key="card.text"
      :class="{ 'is-front': card.front }"
      :transform="`translate(${card.x} ${card.y}) rotate(${card.angle})`"
    >
      <rect
        class="card"
        :x="-CARD_WIDTH / 2"
        :y="-CARD_HEIGHT / 2"
        :width="CARD_WIDTH"
        :height="CARD_HEIGHT"
        rx="12"
      />
      <text class="glyph">{{ card.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
.random-mix-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 文字の大きさ・線の太さは viewBox（320 × 180）の単位 */
.card {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 4;
}

.glyph {
  fill: var(--color-text);
  font-size: 64px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}

.is-front .card {
  fill: var(--color-primary);
  stroke: var(--color-primary);
}

.is-front .glyph {
  fill: var(--color-on-primary);
}
</style>
