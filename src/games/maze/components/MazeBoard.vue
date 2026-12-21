<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import { NARROW_SCREEN_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { usePointerDrag } from '@/composables/usePointerDrag'
import type { Rect } from '@/utils/pointer'
import {
  FRUIT_BORDER_WIDTH,
  FRUIT_EMOJI_DY,
  FRUIT_EMOJI_SCALE,
  FRUIT_GRABBED_BORDER_WIDTH,
  FRUIT_HIT_RADIUS,
  FRUIT_SHADOW_OFFSET,
  FRUIT_SIZE,
  TRAIL_DOT_GAP,
  SHOP_LABEL,
  SHOP_SIZE,
  START_LABEL,
  TRAIL_WIDTH,
  WALL_WIDTH,
} from '../constants'
import {
  boardLayout,
  cellCenter,
  toDisplayPosition,
  toDisplaySegment,
  toMazePoint,
  trailPoints,
  wallSegments,
} from '../logic'
import type { BoardOrientation, Cell, Fruit, Maze, MazePosition } from '../types'
import MazeShopIcon from './MazeShopIcon.vue'

/**
 * めいろの盤面。表示して操作を親に伝えるだけで、くだものの位置は決めない。
 * 操作：くだものを掴んでなぞる（dragTo・release）、隣のマスのタップ（tapCell）。
 * せまい画面（スマホの縦向き）では縦と横を入れかえた縦長の盤で描く（スタートが上・おみせが下）。
 * 親とやり取りする位置・マスは、どちらの向きでも本来のめいろの座標。
 */
const props = defineProps<{
  maze: Maze
  fruit: Fruit
  position: MazePosition
  /** true のときは操作を受け付けない（ゴール後・ボタンの押下表示中） */
  disabled: boolean
  /** ゴールした（くだものをおみせの前に表示する） */
  reached: boolean
}>()
const emit = defineEmits<{
  /** なぞっている指の位置（めいろの座標） */
  dragTo: [target: MazePosition]
  /** なぞり終わった（指を離した・操作が取り消された） */
  release: []
  tapCell: [cell: Cell]
}>()

type BoardItem = { readonly kind: 'fruit' } | { readonly kind: 'cell'; readonly cell: Cell }

const FRUIT_ITEM: BoardItem = { kind: 'fruit' }

const narrow = useMediaQuery(NARROW_SCREEN_QUERY)
const orientation = computed<BoardOrientation>(() => (narrow.value ? 'vertical' : 'horizontal'))

const boardElement = useTemplateRef<HTMLElement>('boardElement')
/** なぞり始めに取った盤面の枠（なぞる間は変わらない） */
let boardRect: Rect | null = null
/**
 * なぞり始めの「くだものの中心 − 指を置いた位置」（めいろの座標）。
 * くだものの端を掴んでも、くだものが指の真下に飛ばず、掴んだ位置のまま動くようにする
 */
let grabOffset: MazePosition = { x: 0, y: 0 }
/** なぞり始めの盤の向き（なぞる間は変えない。boardRect と組で使うため） */
let dragOrientation: BoardOrientation = 'horizontal'

const drag = usePointerDrag<BoardItem>({
  // くだものの上のタップは何もしない（誤って進まないように）
  onTap: (item) => {
    if (item.kind === 'cell') emit('tapCell', item.cell)
  },
  // 離したときの処理は、dragging の変化で release として伝える（pointercancel も同じに扱うため）
  onDrop: () => {},
  // くだものは指の真下の通路に合わせる（ずらすと通路とずれる）
  lift: 0,
  itemKey: (item) => (item.kind === 'fruit' ? 'fruit' : `cell-${item.cell.col}-${item.cell.row}`),
})

// 指の動きを 1 回ずつ処理する（まとめると、曲がり角で指の動きを取りこぼす）
watch(
  () => drag.dragging.value,
  (state, previous) => {
    if (state) {
      if (!previous) {
        boardRect = boardElement.value?.getBoundingClientRect() ?? null
        dragOrientation = orientation.value
        const origin = boardRect
          ? toMazePoint(state.origin, boardRect, props.maze, dragOrientation)
          : null
        grabOffset = origin
          ? { x: props.position.x - origin.x, y: props.position.y - origin.y }
          : { x: 0, y: 0 }
      }
      if (boardRect && !props.disabled) {
        const finger = toMazePoint(state.point, boardRect, props.maze, dragOrientation)
        emit('dragTo', { x: finger.x + grabOffset.x, y: finger.y + grabOffset.y })
      }
    } else if (previous) {
      boardRect = null
      emit('release')
    }
  },
  { flush: 'sync' },
)

function bind(item: BoardItem, draggable: boolean) {
  return props.disabled ? {} : drag.handlers(item, { draggable })
}

const layout = computed(() => boardLayout(props.maze, orientation.value))
const box = computed(() => layout.value.box)
const viewBox = computed(
  () => `${box.value.x} ${box.value.y} ${box.value.width} ${box.value.height}`,
)

/** マスと、その中心の表示の座標 */
const cells = computed(() =>
  Array.from({ length: props.maze.cols * props.maze.rows }, (_, i) => {
    const cell: Cell = { col: i % props.maze.cols, row: Math.floor(i / props.maze.cols) }
    return { cell, center: toDisplayPosition(cellCenter(cell), orientation.value) }
  }),
)

const walls = computed(() =>
  wallSegments(props.maze).map((wall) => toDisplaySegment(wall, orientation.value)),
)

const fruitPosition = computed(() =>
  props.reached ? layout.value.shopFruit : toDisplayPosition(props.position, orientation.value),
)

const trail = computed(() => {
  const toDisplay = (point: MazePosition) => toDisplayPosition(point, orientation.value)
  const points = props.reached
    ? [
        ...trailPoints(props.maze, cellCenter(props.maze.goal)).map(toDisplay),
        layout.value.shopFruit,
      ]
    : trailPoints(props.maze, props.position).map(toDisplay)
  return points.map(({ x, y }) => `${x},${y}`).join(' ')
})

// ゴールしたら、なぞる途中でもおみせの前へ短く動かす
const isDragging = computed(() => !props.reached && drag.dragging.value?.item.kind === 'fruit')
/** 指を置いた瞬間から（動かす前から）掴んだことを見た目で返す */
const isGrabbed = computed(() => drag.pressing.value?.kind === 'fruit')

const fruitStyle = computed(() => ({
  transform: `translate(${fruitPosition.value.x}px, ${fruitPosition.value.y}px)`,
}))

/**
 * 盤面の上に HTML で重ねる文字の位置（表示の座標 → 盤面に対する割合）。
 * 縦長の盤では、端の列の文字が盤の左右からはみ出さないよう、内側に寄せる
 */
function labelStyle(point: MazePosition, halfWidthEm: number) {
  const left = `${((point.x - box.value.x) / box.value.width) * 100}%`
  return {
    left:
      orientation.value === 'vertical'
        ? `clamp(${halfWidthEm}em, ${left}, calc(100% - ${halfWidthEm}em))`
        : left,
    top: `${((point.y - box.value.y) / box.value.height) * 100}%`,
  }
}

// 文字の幅の半分（em）は、文字数の半分（全角の文字は 1 文字 1em）
const startLabelStyle = computed(() => labelStyle(layout.value.startLabel, START_LABEL.length / 2))
const shopLabelStyle = computed(() => labelStyle(layout.value.shopLabel, SHOP_LABEL.length / 2))

const boardStyle = computed(() => ({ '--board-aspect': box.value.width / box.value.height }))
/** 置き場所の最小の高さを決めるための、盤面の高さ（マス単位） */
const areaStyle = computed(() => ({ '--maze-box-height': box.value.height }))
</script>

<template>
  <div
    class="maze-board"
    :class="{ 'is-disabled': disabled }"
    :style="areaStyle"
    @contextmenu.prevent
  >
    <div ref="boardElement" class="board" :style="boardStyle">
      <svg class="board-svg" :viewBox="viewBox" role="img" aria-label="めいろ">
        <!-- マスの当たり判定（タップの代替操作）。マス全体で受ける -->
        <rect
          v-for="{ cell, center } in cells"
          :key="`${cell.col}-${cell.row}`"
          class="cell-hit"
          :x="center.x - 0.5"
          :y="center.y - 0.5"
          width="1"
          height="1"
          v-bind="bind({ kind: 'cell', cell }, false)"
        />

        <polyline
          class="trail"
          :points="trail"
          :stroke-width="TRAIL_WIDTH"
          :stroke-dasharray="`0.01 ${TRAIL_DOT_GAP}`"
        />

        <line
          v-for="(wall, i) in walls"
          :key="i"
          class="wall"
          :x1="wall.x1"
          :y1="wall.y1"
          :x2="wall.x2"
          :y2="wall.y2"
          :stroke-width="WALL_WIDTH"
        />

        <MazeShopIcon :x="layout.shop.x" :y="layout.shop.y" :size="SHOP_SIZE" />

        <g
          class="fruit"
          :class="{ 'is-dragging': isDragging, 'is-grabbed': isGrabbed }"
          :style="fruitStyle"
          v-bind="bind(FRUIT_ITEM, true)"
        >
          <!-- 当たり判定は見た目より大きく（マスいっぱい） -->
          <circle class="fruit-hit" :r="FRUIT_HIT_RADIUS" />
          <circle class="fruit-shadow" :r="FRUIT_SIZE / 2" :cy="FRUIT_SHADOW_OFFSET" />
          <circle
            class="fruit-bg"
            :r="FRUIT_SIZE / 2"
            :stroke-width="isGrabbed ? FRUIT_GRABBED_BORDER_WIDTH : FRUIT_BORDER_WIDTH"
          />
          <text
            class="fruit-emoji"
            :font-size="FRUIT_SIZE * FRUIT_EMOJI_SCALE"
            text-anchor="middle"
            :dy="FRUIT_EMOJI_DY"
          >
            {{ fruit.emoji }}
          </text>
        </g>
      </svg>

      <span class="label" :style="startLabelStyle">{{ START_LABEL }}</span>
      <span class="label" :style="shopLabelStyle">{{ SHOP_LABEL }}</span>
    </div>
  </div>
</template>

<style scoped>
.maze-board {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  /*
   * 1 マス 80px（maze.md の基準）で入る高さか、1 画面に収まる高さの小さいほうを最小にする。
   * 画面が広ければ、残りの高さいっぱいに広がる
   */
  min-height: min(var(--maze-box-height) * var(--maze-cell-standard), var(--board-max-height));
  /* 盤面を、中央の領域の縦・横のどちらか短いほうに合わせて拡大する */
  container-type: size;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.board {
  position: relative;
  aspect-ratio: var(--board-aspect);
  width: min(100cqw, 100cqh * var(--board-aspect));
  /* なぞる間にスクロール・拡大させない（盤のまわりのすき間からはスクロールできる） */
  touch-action: none;
}

.board-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.cell-hit {
  fill: transparent;
  /* 塗りの範囲だけで受ける（all だと線の太さ（既定 1＝1 マス）の分も当たり判定になり、隣のマスまで広がる） */
  pointer-events: fill;
}

.trail {
  fill: none;
  stroke: var(--color-maze-trail);
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.wall {
  stroke: var(--color-maze-wall);
  stroke-linecap: round;
  pointer-events: none;
}

.fruit {
  cursor: grab;
  transition: transform var(--duration-move) ease-out;
}

/* なぞる間は指にそのまま追従させる */
.fruit.is-dragging {
  cursor: grabbing;
  transition: none;
}

.is-disabled .fruit {
  cursor: default;
}

.fruit-hit {
  fill: transparent;
  /* 塗りの範囲だけで受ける（all だと線の太さ（既定 1＝1 マス）の分も当たり判定になり、隣のマスまで広がる） */
  pointer-events: fill;
}

.fruit-shadow {
  fill: var(--color-maze-fruit-shadow);
  pointer-events: none;
}

.fruit-bg {
  fill: var(--color-maze-fruit-bg);
  stroke: var(--color-maze-fruit-border);
  pointer-events: none;
}

/* 掴んでいる間は、台の色を変える（枠の太さも属性で変えるので、色だけに頼らない） */
.fruit.is-grabbed .fruit-bg {
  fill: var(--color-maze-fruit-grabbed-bg);
}

.fruit-emoji {
  font-family: var(--font-family-emoji);
  dominant-baseline: central;
  pointer-events: none;
}

.label {
  position: absolute;
  transform: translate(-50%, -50%);
  color: var(--color-text);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
  white-space: nowrap;
  pointer-events: none;
}
</style>
