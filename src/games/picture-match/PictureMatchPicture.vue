<script setup lang="ts">
/**
 * トップ画面の絵：横に並べたカード 4 まい。1・3 まい目は表（りんご）、2・4 まい目は裏（docs/design/game-picture.md）。
 */
const CARD = { width: 64, height: 100, y: 40 }
const CARDS = [
  { x: 14, open: true },
  { x: 90, open: false },
  { x: 166, open: true },
  { x: 242, open: false },
] as const
/** 裏の模様（白い線の四角）と、カードのふちの間 */
const PATTERN_INSET = 10
</script>

<template>
  <svg class="picture-match-picture" viewBox="0 0 320 180">
    <g v-for="card in CARDS" :key="card.x">
      <rect
        :class="card.open ? 'front' : 'back'"
        :x="card.x"
        :y="CARD.y"
        :width="CARD.width"
        :height="CARD.height"
        rx="8"
      />
      <text
        v-if="card.open"
        class="emoji"
        :x="card.x + CARD.width / 2"
        :y="CARD.y + CARD.height / 2"
      >
        🍎
      </text>
      <rect
        v-else
        class="pattern"
        :x="card.x + PATTERN_INSET"
        :y="CARD.y + PATTERN_INSET"
        :width="CARD.width - PATTERN_INSET * 2"
        :height="CARD.height - PATTERN_INSET * 2"
        rx="4"
      />
    </g>
  </svg>
</template>

<style scoped>
.picture-match-picture {
  display: block;
  width: 100%;
  height: 100%;
}

.front {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 4;
}

.back {
  fill: var(--color-primary);
  stroke: var(--color-primary);
  stroke-width: 4;
}

.pattern {
  fill: none;
  stroke: var(--color-on-primary);
  stroke-width: 3;
}

.emoji {
  font-family: var(--font-family-emoji);
  font-size: 44px;
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
