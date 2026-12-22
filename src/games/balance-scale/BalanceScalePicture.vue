<script setup lang="ts">
/**
 * トップ画面の絵：左の皿にねこ、右の皿にぞうがのり、右（重いほう）へ傾いたてんびん（docs/design/game-picture.md）。
 */
const PIECE_RADIUS = 42
const PANS = [
  { emoji: '🐈', x: 88, plateY: 94 },
  { emoji: '🐘', x: 232, plateY: 120 },
] as const
/** 皿から棒までの柱の長さ */
const POST_LENGTH = 18
const PIVOT = { x: 160, y: 125 }
</script>

<template>
  <svg class="balance-scale-picture" viewBox="0 0 320 180">
    <polygon
      class="foot"
      :points="`${PIVOT.x},${PIVOT.y} ${PIVOT.x + 30},172 ${PIVOT.x - 30},172`"
    />
    <line
      class="frame"
      :x1="PANS[0].x"
      :y1="PANS[0].plateY + POST_LENGTH"
      :x2="PANS[1].x"
      :y2="PANS[1].plateY + POST_LENGTH"
    />
    <g v-for="pan in PANS" :key="pan.emoji">
      <line class="frame" :x1="pan.x" :y1="pan.plateY" :x2="pan.x" :y2="pan.plateY + POST_LENGTH" />
      <line class="frame" :x1="pan.x - 60" :y1="pan.plateY" :x2="pan.x + 60" :y2="pan.plateY" />
      <circle class="disc" :cx="pan.x" :cy="pan.plateY - PIECE_RADIUS - 6" :r="PIECE_RADIUS" />
      <text class="emoji" :x="pan.x" :y="pan.plateY - PIECE_RADIUS - 6">{{ pan.emoji }}</text>
    </g>
  </svg>
</template>

<style scoped>
.balance-scale-picture {
  display: block;
  width: 100%;
  height: 100%;
}

.foot {
  fill: var(--color-balance-foot);
}

.frame {
  stroke: var(--color-balance-frame);
  stroke-width: 7;
  stroke-linecap: round;
}

.disc {
  fill: var(--color-surface);
  stroke: var(--color-primary);
  stroke-width: 4;
}

.emoji {
  font-family: var(--font-family-emoji);
  font-size: 50px;
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
