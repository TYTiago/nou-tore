<script setup lang="ts">
/** トップ画面の絵：三角と四角が入った枠と、あと 1 枚の三角（自作の SVG。docs/design/game-picture.md） */
</script>

<template>
  <svg class="shape-puzzle-picture" viewBox="0 0 320 180">
    <rect class="frame" x="10" y="20" width="140" height="140" />
    <polygon class="piece piece--square" points="10,20 150,20 150,90 10,90" />
    <polygon class="piece piece--triangle" points="10,90 150,90 10,160" />
    <polygon class="piece piece--rest" points="310,65 310,135 170,135" />
    <rect class="frame-line" x="10" y="20" width="140" height="140" />
  </svg>
</template>

<style scoped>
.shape-puzzle-picture {
  display: block;
  width: 100%;
  height: 100%;
}

/* 線の太さは viewBox（320 × 180）の単位 */
.frame {
  fill: var(--color-slot-bg);
}

.frame-line {
  fill: none;
  stroke: var(--color-shape-line);
  stroke-width: 5;
}

.piece {
  stroke: var(--color-shape-line);
  stroke-width: 3;
  stroke-linejoin: round;
}

.piece--square {
  fill: var(--color-shape-2);
}

.piece--triangle {
  fill: var(--color-shape-1);
}

.piece--rest {
  fill: var(--color-shape-3);
}
</style>
