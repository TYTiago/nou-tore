<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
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
  SHOP_LABEL_OFFSET_X,
  SHOP_LABEL_OFFSET_Y,
  SHOP_OFFSET_X,
  SHOP_OFFSET_Y,
  SHOP_SIZE,
  TRAIL_WIDTH,
  WALL_WIDTH,
  BOARD_MARGIN_LEFT,
} from '../constants'
import {
  boardBox,
  cellCenter,
  shopFruitPosition,
  toMazePoint,
  trailPoints,
  wallSegments,
} from '../logic'
import type { Cell, Fruit, Maze, MazePosition } from '../types'
import MazeShopIcon from './MazeShopIcon.vue'

/**
 * めいろの盤面。表示して操作を親に伝えるだけで、くだものの位置は決めない。
 * 操作：くだものを掴んでなぞる（dragTo・release）、隣のマスのタップ（tapCell）。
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

const boardElement = useTemplateRef<HTMLElement>('boardElement')
/** なぞり始めに取った盤面の枠（なぞる間は変わらない） */
let boardRect: Rect | null = null
/**
 * なぞり始めの「くだものの中心 − 指を置いた位置」（めいろの座標）。
 * くだものの端を掴んでも、くだものが指の真下に飛ばず、掴んだ位置のまま動くようにする
 */
let grabOffset: MazePosition = { x: 0, y: 0 }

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
        const origin = boardRect ? toMazePoint(state.origin, boardRect, props.maze) : null
        grabOffset = origin
          ? { x: props.position.x - origin.x, y: props.position.y - origin.y }
          : { x: 0, y: 0 }
      }
      if (boardRect && !props.disabled) {
        const finger = toMazePoint(state.point, boardRect, props.maze)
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

const box = computed(() => boardBox(props.maze))
const viewBox = computed(
  () => `${box.value.x} ${box.value.y} ${box.value.width} ${box.value.height}`,
)

const cells = computed(() =>
  Array.from({ length: props.maze.cols * props.maze.rows }, (_, i) => ({
    col: i % props.maze.cols,
    row: Math.floor(i / props.maze.cols),
  })),
)

const walls = computed(() => wallSegments(props.maze))

const fruitPosition = computed(() =>
  props.reached ? shopFruitPosition(props.maze) : props.position,
)

const trail = computed(() => {
  const points = props.reached
    ? [...trailPoints(props.maze, cellCenter(props.maze.goal)), shopFruitPosition(props.maze)]
    : trailPoints(props.maze, props.position)
  return points.map(({ x, y }) => `${x},${y}`).join(' ')
})

// ゴールしたら、なぞる途中でもおみせの前へ短く動かす
const isDragging = computed(() => !props.reached && drag.dragging.value?.item.kind === 'fruit')
/** 指を置いた瞬間から（動かす前から）掴んだことを見た目で返す */
const isGrabbed = computed(() => drag.pressing.value?.kind === 'fruit')

const fruitStyle = computed(() => ({
  transform: `translate(${fruitPosition.value.x}px, ${fruitPosition.value.y}px)`,
}))

/** 盤面の上に HTML で重ねる文字の位置（めいろの座標 → 盤面に対する割合） */
function labelStyle(x: number, y: number) {
  return {
    left: `${((x - box.value.x) / box.value.width) * 100}%`,
    top: `${((y - box.value.y) / box.value.height) * 100}%`,
  }
}

// 「スタート」は左の余白の真ん中（めいろの左端は -0.5）
const startLabelStyle = computed(() =>
  labelStyle(-0.5 - BOARD_MARGIN_LEFT / 2, props.maze.start.row),
)
const shopLabelStyle = computed(() =>
  labelStyle(props.maze.goal.col + SHOP_LABEL_OFFSET_X, props.maze.goal.row + SHOP_LABEL_OFFSET_Y),
)

const boardStyle = computed(() => ({ '--board-aspect': box.value.width / box.value.height }))
</script>

<template>
  <div class="maze-board" :class="{ 'is-disabled': disabled }" @contextmenu.prevent>
    <div ref="boardElement" class="board" :style="boardStyle">
      <svg class="board-svg" :viewBox="viewBox" role="img" aria-label="めいろ">
        <!-- マスの当たり判定（タップの代替操作）。マス全体で受ける -->
        <rect
          v-for="cell in cells"
          :key="`${cell.col}-${cell.row}`"
          class="cell-hit"
          :x="cell.col - 0.5"
          :y="cell.row - 0.5"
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

        <MazeShopIcon
          :x="maze.goal.col + SHOP_OFFSET_X"
          :y="maze.goal.row + SHOP_OFFSET_Y"
          :size="SHOP_SIZE"
        />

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

      <span class="label" :style="startLabelStyle">スタート</span>
      <span class="label" :style="shopLabelStyle">おみせ</span>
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
  min-height: 0;
  /* 盤面を、中央の領域の縦・横のどちらか短いほうに合わせて拡大する */
  container-type: size;
  /* なぞる間にスクロール・拡大させない */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.board {
  position: relative;
  aspect-ratio: var(--board-aspect);
  width: min(100cqw, 100cqh * var(--board-aspect));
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
