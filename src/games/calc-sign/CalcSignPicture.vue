<script setup lang="ts">
/**
 * トップ画面の絵：「3 □ 4 ＝ 7」（自作の SVG。docs/design/game-picture.md）。
 * 文字は 1 つずつ位置を決めて置く（端末のフォントの字幅で式がずれないように）
 */
const GLYPHS = [
  { x: 28, text: '3' },
  { x: 156, text: '4' },
  { x: 216, text: '＝' },
  { x: 284, text: '7' },
] as const
/** きごうの枠（中心の x と大きさ） */
const BOX_X = 92
const BOX_SIZE = 64
const CENTER_Y = 90
</script>

<template>
  <svg class="calc-sign-picture" viewBox="0 0 320 180">
    <text v-for="glyph in GLYPHS" :key="glyph.x" class="glyph" :x="glyph.x" :y="CENTER_Y">
      {{ glyph.text }}
    </text>
    <rect
      class="sign-box"
      :x="BOX_X - BOX_SIZE / 2"
      :y="CENTER_Y - BOX_SIZE / 2"
      :width="BOX_SIZE"
      :height="BOX_SIZE"
      rx="10"
    />
  </svg>
</template>

<style scoped>
.calc-sign-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 文字の大きさ・線の太さは viewBox（320 × 180）の単位 */
.glyph {
  fill: var(--color-text);
  font-size: 60px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}

.sign-box {
  fill: var(--color-slot-bg);
  stroke: var(--color-border);
  stroke-width: 4;
  stroke-dasharray: 10 6;
}
</style>
