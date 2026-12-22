<script setup lang="ts">
import { computed } from 'vue'
import type { YenDenomination } from '../types'

/**
 * お札・硬貨の絵（自作の SVG）。本物の図柄はまねず、色・穴の有無・数字で見分けられるようにする。
 * 大きさは使う側の CSS で決める（縦横比を保つ）。読み上げは使う側でまとめて付けるので、ここでは隠す
 */
const props = defineProps<{ value: YenDenomination }>()

/** 硬貨の絵の 1 辺と中心（viewBox の単位） */
const COIN_SIZE = 100
const CENTER = COIN_SIZE / 2
const COIN_RADIUS = 47
/** 縁の内側の飾りの輪 */
const INNER_RING_RADIUS = 40
/**
 * 穴のある硬貨（5円・50円）の穴。数字を大きく書けるよう、穴は真ん中より少し下に開け、数字は穴の上に書く
 */
const HOLE_RADIUS = 9
const HOLE_CENTER_Y = 66
const HOLED_LABEL_Y = 36
/** 数字の大きさ（viewBox の単位）。けた数が多いほど小さくし、縁からはみ出さないようにする */
const LABEL_SIZE_HOLED = 34
const LABEL_SIZE_3_DIGITS = 34
const LABEL_SIZE_SHORT = 46
/** お札の絵の幅と高さ（本物とほぼ同じ 2：1）と、内側の枠までの幅 */
const BILL_WIDTH = 200
const BILL_HEIGHT = 100
const BILL_INSET = 8
const BILL_LABEL_SIZE = 42
const BILL_VALUE = 1000

const COIN_COLOR: Readonly<Record<Exclude<YenDenomination, typeof BILL_VALUE>, string>> = {
  500: 'gold',
  100: 'silver',
  50: 'silver',
  10: 'copper',
  5: 'brass',
  1: 'aluminum',
}

const holed = computed(() => props.value === 50 || props.value === 5)
const labelSize = computed(() => {
  if (holed.value) return LABEL_SIZE_HOLED
  return String(props.value).length >= 3 ? LABEL_SIZE_3_DIGITS : LABEL_SIZE_SHORT
})

/** 円の形のパス（穴のある硬貨を、外の円から内の円をくり抜いて描くため） */
function circlePath(cx: number, cy: number, r: number): string {
  return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`
}
const HOLED_COIN_PATH = `${circlePath(CENTER, CENTER, COIN_RADIUS)} ${circlePath(CENTER, HOLE_CENTER_Y, HOLE_RADIUS)}`
</script>

<template>
  <svg
    v-if="value === BILL_VALUE"
    class="money-piece money-piece--bill"
    :viewBox="`0 0 ${BILL_WIDTH} ${BILL_HEIGHT}`"
    aria-hidden="true"
  >
    <rect class="bill" x="2" y="2" :width="BILL_WIDTH - 4" :height="BILL_HEIGHT - 4" rx="6" />
    <rect
      class="bill-frame"
      :x="BILL_INSET"
      :y="BILL_INSET"
      :width="BILL_WIDTH - BILL_INSET * 2"
      :height="BILL_HEIGHT - BILL_INSET * 2"
      rx="3"
    />
    <text class="label" :x="BILL_WIDTH / 2" :y="BILL_HEIGHT / 2" :font-size="BILL_LABEL_SIZE">
      {{ value }}円
    </text>
  </svg>
  <svg
    v-else
    class="money-piece money-piece--coin"
    :class="`money-piece--${COIN_COLOR[value]}`"
    :viewBox="`0 0 ${COIN_SIZE} ${COIN_SIZE}`"
    aria-hidden="true"
  >
    <path v-if="holed" class="coin" :d="HOLED_COIN_PATH" fill-rule="evenodd" />
    <circle v-else class="coin" :cx="CENTER" :cy="CENTER" :r="COIN_RADIUS" />
    <circle class="inner-ring" :cx="CENTER" :cy="CENTER" :r="INNER_RING_RADIUS" />
    <text class="label" :x="CENTER" :y="holed ? HOLED_LABEL_Y : CENTER" :font-size="labelSize">
      {{ value }}
    </text>
  </svg>
</template>

<style scoped>
.money-piece {
  display: block;
  overflow: visible;
}

.coin {
  stroke: var(--color-coin-rim);
  stroke-width: 3;
}

.money-piece--gold .coin {
  fill: var(--color-coin-gold);
}

.money-piece--silver .coin {
  fill: var(--color-coin-silver);
}

.money-piece--copper .coin {
  fill: var(--color-coin-copper);
}

.money-piece--brass .coin {
  fill: var(--color-coin-brass);
}

.money-piece--aluminum .coin {
  fill: var(--color-coin-aluminum);
}

/* 縁の内側の輪（硬貨らしく見せる飾り。数字より細く薄くする） */
.inner-ring {
  fill: none;
  stroke: var(--color-coin-rim);
  stroke-width: 1.5;
  opacity: 0.6;
}

.bill {
  fill: var(--color-bill-bg);
  stroke: var(--color-bill-border);
  stroke-width: 3;
}

.bill-frame {
  fill: none;
  stroke: var(--color-bill-border);
  stroke-width: 1.5;
  opacity: 0.6;
}

.label {
  fill: var(--color-text);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
