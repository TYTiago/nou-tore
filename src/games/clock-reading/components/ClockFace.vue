<script setup lang="ts">
import { computed } from 'vue'
import {
  HOURS_ON_DIAL,
  MINUTES_PER_DIAL_NUMBER,
  MINUTES_PER_HOUR,
  hourHandAngle,
  minuteHandAngle,
} from '../logic'
import type { ClockTime } from '../types'

/**
 * 時計の絵（自作の SVG）。大きさは使う側の CSS で決める（縦横比を保って置き場所に収まる）。
 * 短い針と長い針は、太さ・長さ・色の 3 つで区別する。答えになる時刻は読み上げに出さない。
 */
const props = defineProps<{
  time: ClockTime
}>()

/** 絵の 1 辺（viewBox の単位）と中心の座標 */
const VIEW_SIZE = 200
const CENTER = VIEW_SIZE / 2
const VIEW_BOX = `0 0 ${VIEW_SIZE} ${VIEW_SIZE}`
/** 文字盤の半径と、中心の丸の半径 */
const DIAL_RADIUS = 96
const PIVOT_RADIUS = 7
const DEGREES_PER_TURN = 360
/** 目盛りの外側の半径と、内側の半径（5分ごとは長く、そのほかは短い） */
const TICK_OUTER = 94
const TICK_INNER_MAJOR = 84
const TICK_INNER_MINOR = 89
/** 数字を置く円の半径 */
const NUMBER_RADIUS = 70
const HOUR_HAND_LENGTH = 50
const MINUTE_HAND_LENGTH = 80

/** 12 の向きを 0 度として右回りに angle 度、中心から radius の所の座標 */
function pointAt(angle: number, radius: number): { x: number; y: number } {
  const radian = (angle * Math.PI) / (DEGREES_PER_TURN / 2)
  return { x: CENTER + radius * Math.sin(radian), y: CENTER - radius * Math.cos(radian) }
}

const ticks = Array.from({ length: MINUTES_PER_HOUR }, (_, minute) => {
  const major = minute % MINUTES_PER_DIAL_NUMBER === 0
  const angle = (minute * DEGREES_PER_TURN) / MINUTES_PER_HOUR
  const inner = pointAt(angle, major ? TICK_INNER_MAJOR : TICK_INNER_MINOR)
  const outer = pointAt(angle, TICK_OUTER)
  return { minute, major, x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y }
})

const numbers = Array.from({ length: HOURS_ON_DIAL }, (_, i) => {
  const value = i + 1
  const { x, y } = pointAt((value * DEGREES_PER_TURN) / HOURS_ON_DIAL, NUMBER_RADIUS)
  return { value, x, y }
})

const hourRotation = computed(() => `rotate(${hourHandAngle(props.time)} ${CENTER} ${CENTER})`)
const minuteRotation = computed(() => `rotate(${minuteHandAngle(props.time)} ${CENTER} ${CENTER})`)
</script>

<template>
  <svg class="clock-face" :viewBox="VIEW_BOX" role="img" aria-label="とけい">
    <circle class="dial" :cx="CENTER" :cy="CENTER" :r="DIAL_RADIUS" />
    <line
      v-for="tick in ticks"
      :key="tick.minute"
      class="tick"
      :class="{ 'tick--major': tick.major }"
      :x1="tick.x1"
      :y1="tick.y1"
      :x2="tick.x2"
      :y2="tick.y2"
    />
    <line
      class="hand hour-hand"
      :x1="CENTER"
      :y1="CENTER"
      :x2="CENTER"
      :y2="CENTER - HOUR_HAND_LENGTH"
      :transform="hourRotation"
    />
    <line
      class="hand minute-hand"
      :x1="CENTER"
      :y1="CENTER"
      :x2="CENTER"
      :y2="CENTER - MINUTE_HAND_LENGTH"
      :transform="minuteRotation"
    />
    <circle class="pivot" :cx="CENTER" :cy="CENTER" :r="PIVOT_RADIUS" />
    <!-- 数字は針より上に描き、文字盤の色のふちで長い針の上でも読めるようにする -->
    <text v-for="number in numbers" :key="number.value" class="number" :x="number.x" :y="number.y">
      {{ number.value }}
    </text>
  </svg>
</template>

<style scoped>
.clock-face {
  display: block;
}

.dial {
  fill: var(--color-clock-face);
  stroke: var(--color-clock-rim);
  stroke-width: 4;
}

.tick {
  stroke: var(--color-clock-tick);
  stroke-width: 1.5;
}

.tick--major {
  stroke-width: 3;
}

.hand {
  stroke-linecap: round;
}

.hour-hand {
  stroke: var(--color-clock-hour-hand);
  stroke-width: 12;
}

.minute-hand {
  stroke: var(--color-clock-minute-hand);
  stroke-width: 5;
}

.pivot {
  fill: var(--color-clock-hour-hand);
}

/* 線の太さ・文字の大きさは viewBox（200 四方）の単位。時計と一緒に拡大・縮小する（画面の px ではない） */
.number {
  fill: var(--color-clock-number);
  stroke: var(--color-clock-face);
  stroke-width: 6;
  stroke-linejoin: round;
  paint-order: stroke;
  font-size: 28px;
  font-weight: var(--font-weight-bold);
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
