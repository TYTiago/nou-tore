<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { TAP_DEBOUNCE_MS, usePointerDrag } from '@/composables/usePointerDrag'
import type { Rect } from '@/utils/pointer'
import {
  DRAW_LABEL,
  LINE_WIDTH,
  PREVIEW_DASH,
  SELECTED_DOT_RADIUS,
  SELECTED_RING_RADIUS,
  SELECTED_RING_WIDTH,
  TAP_HIT_RADIUS,
} from '../constants'
import { toGridPoint, traceSwipe } from '../logic'
import type { Dot, Figure, GridPoint, Segment } from '../types'
import DotGridFigure from './DotGridFigure.vue'

/**
 * 描く盤。表示して操作を親に伝えるだけで、線は持たない（親が持つ）。
 * 操作：点から点へのスワイプ（draw）、点のタップ（tapDot）。
 * 点の外から始めたスワイプは何も起きない（点の当たり判定の円にだけリスナーを付ける）。
 */
const props = defineProps<{
  /** 1 辺の点の数 */
  size: number
  lines: Figure
  /** タップで選んでいる点 */
  selected: Dot | null
  /** true のときは操作を受け付けない（できたあと・ボタンの押下表示中） */
  disabled: boolean
  /** できた（線をお手本と同じ色で描く） */
  done: boolean
}>()
const emit = defineEmits<{
  /** スワイプで新しく引いた線（1 回の指の動きで複数のことがある） */
  draw: [segments: readonly Segment[]]
  tapDot: [dot: Dot]
}>()

const boardElement = useTemplateRef<HTMLElement>('boardElement')
/** スワイプ中の、最後にふれた点（次の線はここから引く） */
const swipeCurrent = ref<Dot | null>(null)
/** スワイプ中の指の位置（仮の線の先） */
const fingerPoint = ref<GridPoint | null>(null)
/** スワイプを始めたときに取った盤の枠（スワイプの間は変わらない） */
let boardRect: Rect | null = null
/** 前の指の位置（点の座標）。ここから今の位置までにふれた点を調べる */
let lastPoint: GridPoint | null = null
/** このスワイプで線を 1 本でも引いたか（引いていなければ、点の中の小さな動きとしてタップに扱う） */
let gestureDrew = false
/**
 * 指を離したときに、最後の指の動きから離した位置までを調べるための、スワイプの最後の状態。
 * usePointerDrag は離したとき dragging を null にしてから onDrop を呼ぶため、
 * dragging の watch の後始末で消す前にここへ移しておく（onDrop で使ったら消す）
 */
let endedSwipe: {
  readonly current: Dot
  readonly lastPoint: GridPoint
  readonly rect: Rect
} | null = null
/** 最後にタップとして伝えた点と時刻（onDrop からのタップも続けての誤タップを無視するため） */
let lastTap: { readonly key: string; readonly time: number } | null = null

const dotKey = (dot: Dot) => `${dot.col}-${dot.row}`

function emitTap(dot: Dot): void {
  const key = dotKey(dot)
  const time = Date.now()
  if (lastTap && lastTap.key === key && time - lastTap.time < TAP_DEBOUNCE_MS) return
  lastTap = { key, time }
  emit('tapDot', dot)
}

const drag = usePointerDrag<Dot>({
  onTap: emitTap,
  onDrop: (dot, point) => {
    const ended = endedSwipe
    endedSwipe = null
    if (!ended || props.disabled) return
    // 最後の pointermove から離した位置までにふれた点も線にする（速く動かして離したときの取りこぼし対策）
    const grid = toGridPoint(point, ended.rect, props.size)
    const result = traceSwipe(ended.current, ended.lastPoint, grid, props.size)
    if (result.segments.length > 0) {
      emit('draw', result.segments)
      return
    }
    // 線を 1 本も引かず、始めた点の中で離した → 点の中の小さな動き（手の震え）としてタップに扱う
    if (!gestureDrew && Math.hypot(grid.x - dot.col, grid.y - dot.row) <= TAP_HIT_RADIUS) {
      emitTap(dot)
    }
  },
  // 指の真下の点を調べる（ずらすと点とずれる）
  lift: 0,
  itemKey: dotKey,
})

// 指の動きを 1 回ずつ処理する（まとめると、通った点を取りこぼす）
watch(
  () => drag.dragging.value,
  (state, previous) => {
    if (state) {
      if (!previous) {
        boardRect = boardElement.value?.getBoundingClientRect() ?? null
        swipeCurrent.value = state.item
        lastPoint = boardRect ? toGridPoint(state.origin, boardRect, props.size) : null
        gestureDrew = false
        endedSwipe = null
      }
      if (!boardRect || !lastPoint || !swipeCurrent.value || props.disabled) return
      const point = toGridPoint(state.point, boardRect, props.size)
      const result = traceSwipe(swipeCurrent.value, lastPoint, point, props.size)
      lastPoint = point
      swipeCurrent.value = result.current
      fingerPoint.value = point
      if (result.segments.length > 0) {
        gestureDrew = true
        emit('draw', result.segments)
      }
    } else if (previous) {
      // 離したときは、このあと onDrop で使う（取り消し（pointercancel）のときは onDrop が呼ばれず、次の開始で消える）
      endedSwipe =
        boardRect && lastPoint && swipeCurrent.value
          ? { current: swipeCurrent.value, lastPoint, rect: boardRect }
          : null
      boardRect = null
      lastPoint = null
      swipeCurrent.value = null
      fingerPoint.value = null
    }
  },
  { flush: 'sync' },
)

// できた・押下表示中になったら、スワイプの途中でも止める
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) drag.cancel()
  },
)

function bind(dot: Dot) {
  return props.disabled ? {} : drag.handlers(dot)
}

const dots = computed<Dot[]>(() =>
  Array.from({ length: props.size * props.size }, (_, i) => ({
    col: i % props.size,
    row: Math.floor(i / props.size),
  })),
)

/** 目立たせる点：スワイプ中の点 → 指を置いている点 → タップで選んでいる点 */
const highlighted = computed<Dot | null>(() =>
  props.disabled ? null : (swipeCurrent.value ?? drag.pressing.value ?? props.selected),
)

const preview = computed(() =>
  swipeCurrent.value && fingerPoint.value
    ? { from: swipeCurrent.value, to: fingerPoint.value }
    : null,
)
</script>

<template>
  <div
    ref="boardElement"
    class="dot-copy-draw-board"
    :class="{ 'is-disabled': disabled }"
    @contextmenu.prevent
  >
    <DotGridFigure :size="size" :lines="lines" :tone="done ? 'model' : 'drawn'" :label="DRAW_LABEL">
      <line
        v-if="preview"
        class="preview"
        :x1="preview.from.col"
        :y1="preview.from.row"
        :x2="preview.to.x"
        :y2="preview.to.y"
        :stroke-width="LINE_WIDTH"
        :stroke-dasharray="PREVIEW_DASH"
      />
      <g v-if="highlighted" class="highlight">
        <circle
          class="highlight-ring"
          :cx="highlighted.col"
          :cy="highlighted.row"
          :r="SELECTED_RING_RADIUS"
          :stroke-width="SELECTED_RING_WIDTH"
        />
        <circle
          class="highlight-dot"
          :cx="highlighted.col"
          :cy="highlighted.row"
          :r="SELECTED_DOT_RADIUS"
        />
      </g>
      <!-- 点の当たり判定（見た目の点より大きく、となりの点と重ならない） -->
      <circle
        v-for="dot in dots"
        :key="`${dot.col}-${dot.row}`"
        class="dot-hit"
        :cx="dot.col"
        :cy="dot.row"
        :r="TAP_HIT_RADIUS"
        v-bind="bind(dot)"
      />
    </DotGridFigure>
  </div>
</template>

<style scoped>
.dot-copy-draw-board {
  width: 100%;
  height: 100%;
  /* スワイプの間にスクロール・拡大させない（盤のまわりのすき間からはスクロールできる） */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.preview {
  stroke: var(--color-dot-copy-drawn-line);
  stroke-linecap: round;
  pointer-events: none;
}

.highlight {
  pointer-events: none;
}

.highlight-ring {
  fill: none;
  stroke: var(--color-dot-copy-selected);
}

.highlight-dot {
  fill: var(--color-dot-copy-selected);
}

.dot-hit {
  fill: transparent;
  cursor: pointer;
  /* 塗りの範囲だけで受ける（all だと線の太さの分も当たり判定になり、となりの点まで広がる） */
  pointer-events: fill;
}

.is-disabled .dot-hit {
  cursor: default;
}
</style>
