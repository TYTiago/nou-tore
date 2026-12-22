<script setup lang="ts">
import { PUZZLES } from './data'

/**
 * トップ画面の絵：やさしいの 1 番の A・B の絵を横に並べる（docs/design/game-picture.md）。
 * data.ts の並びが変わっても同じ絵になるよう ID で探す（見つからないときは絵を出さない）
 */
const PICTURE_PUZZLE_ID = 'easy-1'
const puzzle = PUZZLES.find((p) => p.id === PICTURE_PUZZLE_ID)
const base = import.meta.env.BASE_URL
const images = puzzle
  ? [
      { key: 'a', src: `${base}${puzzle.imageA}` },
      { key: 'b', src: `${base}${puzzle.imageB}` },
    ]
  : []
</script>

<template>
  <span class="spot-the-difference-picture">
    <!-- 絵の枠ごと読み上げから外しているので alt は空 -->
    <img
      v-for="image in images"
      :key="image.key"
      class="image"
      :src="image.src"
      alt=""
      :width="puzzle?.width"
      :height="puzzle?.height"
      decoding="async"
    />
  </span>
</template>

<style scoped>
.spot-the-difference-picture {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4cqw;
  width: 100%;
  height: 100%;
}

.image {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  object-fit: contain;
}
</style>
