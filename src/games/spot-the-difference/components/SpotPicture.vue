<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { MARK_PADDING } from '../constants'
import { toRelativePoint } from '../logic'
import type { RelativePoint, RelativeRect } from '../types'

/**
 * まちがいさがしの絵 1 まいと、ちがいの印。
 * タップ（click）した位置を、絵に対する割合（0〜1）にして知らせる。
 * 印は絵と同じ大きさの SVG に、ちがう物を囲む楕円で描く（塗りつぶさない）。
 */
const props = defineProps<{
  src: string
  alt: string
  /** 画像の大きさ（px）。読み込み前の箱の大きさに使う */
  width: number
  height: number
  /** 見つけたちがい（実線の ○） */
  found: readonly RelativeRect[]
  /** 「こたえを 見る」で出す、まだ見つけていないちがい（点線の ○） */
  missed: readonly RelativeRect[]
  disabled: boolean
}>()
const emit = defineEmits<{ tap: [point: RelativePoint] }>()

const box = useTemplateRef<HTMLElement>('box')

interface Ellipse {
  readonly cx: number
  readonly cy: number
  readonly rx: number
  readonly ry: number
}

function toEllipse(rect: RelativeRect): Ellipse {
  return {
    cx: rect.x + rect.width / 2,
    cy: rect.y + rect.height / 2,
    rx: rect.width / 2 + MARK_PADDING,
    ry: rect.height / 2 + MARK_PADDING,
  }
}

const foundMarks = computed(() => props.found.map(toEllipse))
const missedMarks = computed(() => props.missed.map(toEllipse))

/** スマートフォンで画面を指でスクロールしたときは click が出ないので、スクロールでは見つけたことにならない */
function onClick(event: MouseEvent): void {
  if (props.disabled || !box.value) return
  const point = toRelativePoint(
    { x: event.clientX, y: event.clientY },
    box.value.getBoundingClientRect(),
  )
  if (point) emit('tap', point)
}
</script>

<template>
  <div ref="box" class="spot-picture" :class="{ 'is-disabled': disabled }" @click="onClick">
    <img
      class="image"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      decoding="async"
      draggable="false"
    />
    <svg class="marks" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
      <g v-for="(mark, i) in missedMarks" :key="`missed-${i}`" class="mark mark--missed">
        <ellipse class="halo" v-bind="mark" />
        <ellipse class="line" v-bind="mark" />
      </g>
      <g v-for="(mark, i) in foundMarks" :key="`found-${i}`" class="mark mark--found">
        <ellipse class="halo" v-bind="mark" />
        <ellipse class="line" v-bind="mark" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
/* 縦横の比（--spot-aspect）と幅は親（SpotPictures）が決める */
.spot-picture {
  position: relative;
  aspect-ratio: var(--spot-aspect);
  cursor: pointer;
  /* 長押しで画像の保存などのメニューが出ないようにする */
  -webkit-touch-callout: none;
  user-select: none;
}

.spot-picture.is-disabled {
  cursor: default;
}

.image {
  display: block;
  width: 100%;
  height: 100%;
}

.marks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

/* 線の太さ・点線の間かくは、絵の大きさによらず同じにする */
.mark ellipse {
  fill: none;
  vector-effect: non-scaling-stroke;
}

/* どんな色の絵の上でも見えるよう、白い太い線の上に色の線を重ねる */
.halo {
  stroke: var(--color-spot-halo);
  stroke-width: var(--spot-mark-halo-width);
}

.line {
  stroke-width: var(--spot-mark-width);
}

.mark--found .line {
  stroke: var(--color-spot-found);
}

/* 見つけた ○ と、色だけでなく線の形（点線）でも区別する */
.mark--missed .line {
  stroke: var(--color-spot-missed);
  stroke-dasharray: var(--spot-mark-dash);
}
</style>
