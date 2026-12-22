<script setup lang="ts">
/**
 * トップ画面の絵：「3 ＋ 4 ＝ ？」（自作の SVG。docs/design/game-picture.md）。
 * 文字は 1 つずつ位置を決めて置く（端末のフォントの字幅で式がずれないように）
 */
const GLYPHS = [
  { x: 30, text: '3' },
  { x: 86, text: '＋' },
  { x: 142, text: '4' },
  { x: 198, text: '＝' },
] as const
/** 答えの枠（中心の x と大きさ） */
const BOX_X = 276
const BOX_WIDTH = 72
const BOX_HEIGHT = 84
const CENTER_Y = 90
</script>

<template>
  <svg class="add-sub-picture" viewBox="0 0 320 180">
    <text v-for="glyph in GLYPHS" :key="glyph.x" class="glyph" :x="glyph.x" :y="CENTER_Y">
      {{ glyph.text }}
    </text>
    <rect
      class="answer-box"
      :x="BOX_X - BOX_WIDTH / 2"
      :y="CENTER_Y - BOX_HEIGHT / 2"
      :width="BOX_WIDTH"
      :height="BOX_HEIGHT"
      rx="12"
    />
    <text class="glyph" :x="BOX_X" :y="CENTER_Y">？</text>
  </svg>
</template>

<style scoped>
.add-sub-picture {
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

.answer-box {
  fill: var(--color-slot-bg);
  stroke: var(--color-border);
  stroke-width: 4;
  stroke-dasharray: 10 6;
}
</style>
