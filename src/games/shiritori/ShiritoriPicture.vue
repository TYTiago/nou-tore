<script setup lang="ts">
/** トップ画面の絵：「き□ね」のマスと、文字のボタン（自作の SVG。docs/design/game-picture.md） */
const WORD_CELLS = [
  { x: 76, text: 'き' },
  { x: 160, text: '' },
  { x: 244, text: 'ね' },
] as const
const WORD_CELL_SIZE = 76
const WORD_CELL_Y = 58

const LETTER_CELLS = [
  { x: 92, text: 'さ' },
  { x: 160, text: 'つ' },
  { x: 228, text: 'み' },
] as const
const LETTER_CELL_SIZE = 54
const LETTER_CELL_Y = 143
</script>

<template>
  <svg class="shiritori-picture" viewBox="0 0 320 180">
    <g v-for="cell in WORD_CELLS" :key="cell.x">
      <rect
        v-if="cell.text === ''"
        class="blank"
        :x="cell.x - WORD_CELL_SIZE / 2"
        :y="WORD_CELL_Y - WORD_CELL_SIZE / 2"
        :width="WORD_CELL_SIZE"
        :height="WORD_CELL_SIZE"
        rx="10"
      />
      <text v-else class="word" :x="cell.x" :y="WORD_CELL_Y">{{ cell.text }}</text>
    </g>
    <g v-for="cell in LETTER_CELLS" :key="cell.x">
      <rect
        class="letter-card"
        :x="cell.x - LETTER_CELL_SIZE / 2"
        :y="LETTER_CELL_Y - LETTER_CELL_SIZE / 2"
        :width="LETTER_CELL_SIZE"
        :height="LETTER_CELL_SIZE"
        rx="10"
      />
      <text class="letter" :x="cell.x" :y="LETTER_CELL_Y">{{ cell.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
.shiritori-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 文字の大きさ・線の太さは viewBox（320 × 180）の単位 */
.blank {
  fill: var(--color-slot-bg);
  stroke: var(--color-primary);
  stroke-width: 6;
}

.letter-card {
  fill: var(--color-card-bg);
  stroke: var(--color-card-border);
  stroke-width: 4;
}

.word,
.letter {
  fill: var(--color-text);
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}

.word {
  font-size: 68px;
}

.letter {
  font-size: 38px;
}
</style>
