<script setup lang="ts">
/**
 * おみせの絵（自作の SVG）。めいろの SVG の中に置く。
 * x・y は絵の中心、size は大きさ（どれもめいろの座標＝マス単位）。
 */
defineProps<{
  x: number
  y: number
  size: number
}>()

/** 日よけのしま模様（絵の左端からの位置と幅。絵の大きさを 1 とした割合） */
const AWNING_STRIPES = [0, 0.18, 0.36, 0.54, 0.72].map((left) => ({ left, width: 0.18 }))
</script>

<template>
  <g
    class="maze-shop-icon"
    :transform="`translate(${x - size / 2} ${y - size / 2}) scale(${size})`"
    aria-hidden="true"
  >
    <!-- 建物 -->
    <rect class="wall" x="0.1" y="0.38" width="0.8" height="0.6" />
    <!-- 窓 -->
    <rect class="window" x="0.18" y="0.52" width="0.2" height="0.18" />
    <!-- 入口 -->
    <rect class="door" x="0.5" y="0.55" width="0.28" height="0.43" />
    <!-- 日よけ（しま模様） -->
    <rect
      v-for="(stripe, i) in AWNING_STRIPES"
      :key="i"
      :class="i % 2 === 0 ? 'awning' : 'awning-light'"
      :x="0.05 + stripe.left"
      y="0.2"
      :width="stripe.width"
      height="0.2"
    />
    <rect class="awning-frame" x="0.05" y="0.2" width="0.9" height="0.2" />
    <!-- 屋根 -->
    <path class="roof" d="M0.02 0.2 L0.5 0.02 L0.98 0.2 Z" />
  </g>
</template>

<style scoped>
.maze-shop-icon {
  pointer-events: none;
  stroke: var(--color-maze-wall);
  stroke-width: 0.03;
  stroke-linejoin: round;
}

.wall {
  fill: var(--color-maze-shop-wall);
}

.window {
  fill: var(--color-maze-shop-window);
}

.door {
  fill: var(--color-maze-shop-door);
}

.awning {
  fill: var(--color-maze-shop-awning);
  stroke: none;
}

.awning-light {
  fill: var(--color-maze-shop-wall);
  stroke: none;
}

.awning-frame {
  fill: none;
}

.roof {
  fill: var(--color-maze-shop-roof);
}
</style>
