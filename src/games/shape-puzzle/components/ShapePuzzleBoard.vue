<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@/composables/useElementSize'
import { LOW_SCREEN_QUERY, PORTRAIT_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { usePointerDrag } from '@/composables/usePointerDrag'
import type { Point } from '@/utils/pointer'
import {
  FRAME_LABEL,
  FRAME_LINE,
  GUIDE_DASH,
  GUIDE_LINE,
  LABEL_SIZE,
  PREVIEW_DASH,
  PREVIEW_LINE,
  TRAY_LABEL,
} from '../constants'
import { layoutBoard } from '../layout'
import { findDropPosition, moveShape } from '../logic'
import type {
  BoardArrangement,
  BoardState,
  DropTarget,
  GridPoint,
  PieceId,
  PuzzlePieceData,
  Shape,
  ShapePuzzleQuestion,
} from '../types'
import PuzzlePiece from './PuzzlePiece.vue'

/**
 * 枠とピース置き場。表示して操作を親に伝えるだけで、盤の状態は書き換えない。
 * 操作：ピースのタップ（選ぶ）、枠のタップ（選んだピースを置く）、置き場のタップ（戻す）、ピースのドラッグ。
 * 枠とピースは同じ縮尺で描く。大きさと位置は、この要素の広さから layoutBoard で決める。
 */
const props = defineProps<{
  question: ShapePuzzleQuestion
  board: BoardState
  /** 枠の中に、ピースの区切りの線を出す（やさしい） */
  showGuide: boolean
  /** true のときは操作を受け付けない（完成したあと・ボタンの押下表示中） */
  disabled: boolean
}>()
const emit = defineEmits<{
  tapPiece: [id: PieceId]
  tapFrame: [point: GridPoint]
  tapTray: []
  dropPiece: [id: PieceId, target: DropTarget]
}>()

type BoardItem =
  | { readonly kind: 'piece'; readonly id: PieceId }
  | { readonly kind: 'frame' }
  | { readonly kind: 'tray' }

const boardElement = useTemplateRef<HTMLElement>('boardElement')
const area = useElementSize(boardElement)
const isPortrait = useMediaQuery(PORTRAIT_QUERY)
const isLow = useMediaQuery(LOW_SCREEN_QUERY)

const arrangement = computed<BoardArrangement>(() => {
  if (isLow.value) return 'low'
  return isPortrait.value ? 'stacked' : 'side'
})
const layout = computed(() => layoutBoard(props.question, area.value, arrangement.value))

/** 枠をタップした位置（usePointerDrag の onTap には位置が渡らないため、指を置いたときに覚える） */
const framePoint = ref<GridPoint | null>(null)

const drag = usePointerDrag<BoardItem>({
  onTap: (item) => {
    if (item.kind === 'piece') emit('tapPiece', item.id)
    else if (item.kind === 'tray') emit('tapTray')
    else if (framePoint.value) emit('tapFrame', framePoint.value)
  },
  onDrop: (item, point) => {
    if (item.kind !== 'piece') return
    const target = findDropTarget(item.id, point)
    if (target) emit('dropPiece', item.id, target)
  },
  // item は描画のたびに作り直すので、番号で同じ要素かを判定する
  itemKey: (item) => (item.kind === 'piece' ? `piece-${item.id}` : item.kind),
})

/** 画面の位置 → 枠の中のマス目の座標 */
function toGridPoint(point: Point): GridPoint | null {
  const rect = boardElement.value?.getBoundingClientRect()
  if (!rect || !layout.value) return null
  const { frame, cell } = layout.value
  return {
    x: (point.x - rect.left - frame.left) / cell,
    y: (point.y - rect.top - frame.top) / cell,
  }
}

/** ピースの中心が point にあるときの置き先 */
function findDropTarget(id: PieceId, point: Point): DropTarget | null {
  const piece = props.question.pieces[id]
  const center = toGridPoint(point)
  if (!piece || !center) return null
  const { size } = props.question
  const inside = center.x >= 0 && center.y >= 0 && center.x <= size && center.y <= size
  if (!inside) return { kind: 'outside' }
  return {
    kind: 'frame',
    topLeft: { x: center.x - piece.width / 2, y: center.y - piece.height / 2 },
  }
}

function bindPiece(id: PieceId) {
  return props.disabled ? {} : drag.handlers({ kind: 'piece', id })
}

function onAreaPointerdown(kind: 'frame' | 'tray', event: PointerEvent): void {
  if (props.disabled) return
  // ほかの指で操作している間は、その操作を続ける
  if (kind === 'frame' && drag.pressing.value === null) {
    framePoint.value = toGridPoint({ x: event.clientX, y: event.clientY })
  }
  drag.handlers({ kind }, { draggable: false }).onPointerdown(event)
}

// 完成した・ボタンを押したら、ドラッグの途中でも止める
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) drag.cancel()
  },
)

const px = (value: number) => `${value}px`
const toPoints = (shape: Shape, cell: number) =>
  shape.map(({ x, y }) => `${x * cell},${y * cell}`).join(' ')

const frameStyle = computed(() => {
  if (!layout.value) return {}
  const { left, top, width, height } = layout.value.frame
  return {
    left: px(left - FRAME_LINE),
    top: px(top - FRAME_LINE),
    width: px(width + FRAME_LINE * 2),
    height: px(height + FRAME_LINE * 2),
    borderWidth: px(FRAME_LINE),
  }
})
const trayStyle = computed(() => {
  if (!layout.value) return {}
  const { left, top, width, height } = layout.value.tray
  return { left: px(left), top: px(top), width: px(width), height: px(height) }
})

/** 「わく」「ピース」の位置。枠・ピース全体の上（低い画面では左）の真ん中 */
const labels = computed(() => {
  if (!layout.value) return []
  const { frame, group } = layout.value
  return [
    { text: FRAME_LABEL, rect: frame },
    { text: TRAY_LABEL, rect: group },
  ].map(({ text, rect }) => ({
    text,
    style:
      arrangement.value === 'low'
        ? {
            left: px(rect.left - LABEL_SIZE),
            top: px(rect.top + rect.height / 2),
            width: px(LABEL_SIZE),
          }
        : {
            left: px(rect.left + rect.width / 2),
            top: px(rect.top - LABEL_SIZE),
            height: px(LABEL_SIZE),
          },
  }))
})

/** やさしいの手がかり：用意した答えの区切り */
const guides = computed(() => {
  const cell = layout.value?.cell
  if (!props.showGuide || cell === undefined) return []
  return props.question.pieces.map(({ shape, answer }) => toPoints(moveShape(shape, answer), cell))
})

const draggingId = computed(() => {
  const item = drag.dragging.value?.item
  return item?.kind === 'piece' ? item.id : null
})

function pieceStyle({ id }: PuzzlePieceData): Record<string, string> {
  if (!layout.value) return {}
  const { frame, cell, homes } = layout.value
  const placement = props.board.placements[id]
  const home = homes[id] ?? { x: 0, y: 0 }
  return placement
    ? { left: px(frame.left + placement.x * cell), top: px(frame.top + placement.y * cell) }
    : { left: px(home.x), top: px(home.y) }
}

/** ドラッグ中のピースと、離したときに置かれる位置 */
const ghost = computed(() => {
  const dragging = drag.dragging.value
  const cell = layout.value?.cell
  if (!dragging || dragging.item.kind !== 'piece' || cell === undefined) return null
  const piece = props.question.pieces[dragging.item.id]
  if (!piece) return null
  const { x, y } = dragging.point
  const target = findDropTarget(piece.id, dragging.point)
  const position =
    target?.kind === 'frame'
      ? findDropPosition(props.question, props.board, piece.id, target.topLeft)
      : null
  return {
    piece,
    style: { transform: `translate(${x}px, ${y}px) translate(-50%, -50%)` },
    preview: position && toPoints(moveShape(piece.shape, position), cell),
  }
})
</script>

<template>
  <div
    ref="boardElement"
    class="shape-puzzle-board"
    :style="{ '--piece-gap': px(layout?.gap ?? 0) }"
    @contextmenu.prevent
  >
    <template v-if="layout">
      <p
        v-for="label in labels"
        :key="label.text"
        class="label"
        :class="{ 'label--vertical': arrangement === 'low' }"
        :style="label.style"
      >
        {{ label.text }}
      </p>

      <div class="tray" :style="trayStyle" @pointerdown="onAreaPointerdown('tray', $event)" />
      <div class="frame" :style="frameStyle" @pointerdown="onAreaPointerdown('frame', $event)">
        <svg
          class="frame-lines"
          :viewBox="`0 0 ${layout.frame.width} ${layout.frame.height}`"
          aria-hidden="true"
        >
          <polygon
            v-for="(points, i) in guides"
            :key="i"
            class="guide"
            :points="points"
            :stroke-width="GUIDE_LINE"
            :stroke-dasharray="GUIDE_DASH"
          />
        </svg>
      </div>

      <div
        v-for="piece in question.pieces"
        :key="piece.id"
        class="piece"
        :class="{
          'is-placed': board.placements[piece.id],
          'is-selected': board.selected === piece.id,
          'is-drag-source': draggingId === piece.id,
          'is-disabled': disabled,
        }"
        :style="pieceStyle(piece)"
        v-bind="bindPiece(piece.id)"
      >
        <PuzzlePiece
          :shape="piece.shape"
          :cell="layout.cell"
          :color-index="piece.id"
          :state="board.selected === piece.id ? 'selected' : 'idle'"
        />
      </div>

      <!-- 離したときに置かれる位置。置いてあるピースより手前に出す -->
      <svg
        v-if="ghost?.preview"
        class="preview-layer"
        :style="frameStyle"
        :viewBox="`0 0 ${layout.frame.width} ${layout.frame.height}`"
        aria-hidden="true"
      >
        <polygon
          class="preview"
          :points="ghost.preview"
          :stroke-width="PREVIEW_LINE"
          :stroke-dasharray="PREVIEW_DASH"
        />
      </svg>

      <div v-if="ghost" class="ghost" :style="ghost.style" aria-hidden="true">
        <PuzzlePiece
          :shape="ghost.piece.shape"
          :cell="layout.cell"
          :color-index="ghost.piece.id"
          state="dragging"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
/* 中身はすべて絶対配置なので、この要素の大きさは中身で変わらない（最小の高さを付ける） */
.shape-puzzle-board {
  position: relative;
  flex: 1 0 var(--shape-board-min-height);
  align-self: stretch;
  /* 選んだピースの重なりの順番を、この中に閉じる（正誤の記号より手前に出さない） */
  isolation: isolate;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.label {
  position: absolute;
  transform: translateX(-50%);
  font-size: var(--font-size-small);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
  white-space: nowrap;
}

.label--vertical {
  padding-right: var(--space-xs);
  transform: translateY(-50%);
  writing-mode: vertical-rl;
}

.tray {
  position: absolute;
}

.frame {
  position: absolute;
  box-sizing: border-box;
  border-style: solid;
  border-color: var(--color-shape-line);
  background: var(--color-slot-bg);
}

.frame-lines {
  display: block;
  width: 100%;
  height: 100%;
}

.guide {
  fill: none;
  stroke: var(--color-shape-guide);
}

/* ドラッグ中にスクロール・拡大させない（まわりのすき間や枠からはスクロールできる） */
.piece {
  position: absolute;
  touch-action: none;
  cursor: pointer;
}

/* 置き場のピースは、三角の欠けた側も含めて、見た目より広く押せるようにする */
.piece::after {
  content: '';
  position: absolute;
  /* となりのピースと重ならない量まで */
  inset: calc(-1 * min(var(--hit-area-extra), var(--piece-gap) / 2));
}

/* 枠の中では、となりのピースと接するので、図形の形どおりに押せるようにする */
.piece.is-placed {
  pointer-events: none;
}

.piece.is-placed::after {
  content: none;
}

.piece.is-placed :deep(.shape) {
  pointer-events: fill;
}

.piece.is-selected {
  z-index: 1;
}

.piece.is-disabled {
  cursor: default;
}

.is-drag-source {
  visibility: hidden;
}

.preview-layer {
  position: absolute;
  z-index: 2;
  box-sizing: border-box;
  overflow: visible;
  border-style: solid;
  border-color: transparent;
  pointer-events: none;
}

.preview {
  fill: none;
  stroke: var(--color-shape-selected);
}

.ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10;
  pointer-events: none;
}
</style>
