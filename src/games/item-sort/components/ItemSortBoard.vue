<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { DRAG_LIFT_PX, usePointerDrag, type DragState } from '@/composables/usePointerDrag'
import { DROP_MARGIN_PX } from '../constants'
import { contentsOf, resolveDropBox } from '../logic'
import type { ItemSortQuestion, SortState } from '../types'
import SortBoxCard from './SortBoxCard.vue'
import SortPiece from './SortPiece.vue'

/**
 * 箱と品物の盤。表示して操作を親に伝えるだけで、判定はしない。
 * 操作：品物のタップ（選ぶ）、箱のタップ（選んだ品物を入れる）、品物のドラッグ（箱の上で離すと入れる）。
 */
const props = defineProps<{
  question: ItemSortQuestion
  state: SortState
  /** true のときは操作を受け付けない（△ を出している間・クリアしたあとなど） */
  disabled: boolean
}>()
const emit = defineEmits<{
  tapPiece: [pieceId: number]
  tapBox: [boxId: number]
  dropPiece: [pieceId: number, boxId: number]
}>()

type BoardItem = { readonly kind: 'piece' | 'box'; readonly id: number }

/** 基準の端末での列の数。3 列で割り切れるときは 3 列、ほかは 4 列 */
const FEW_COLUMNS = 3
const MANY_COLUMNS = 4
/** 縦向き・せまい画面・低い画面での列の数 */
const STACKED_COLUMNS = 2
/** 貼り紙の幅（文字の数）。いちばん長い 5 文字の分と、物の絵が付くときの絵の分 */
const LABEL_CHARS = 5
const LABEL_CHARS_WITH_ICON = 6.5

const boardElement = useTemplateRef<HTMLElement>('boardElement')

const drag = usePointerDrag<BoardItem>({
  onTap: ({ kind, id }) => {
    if (kind === 'piece') emit('tapPiece', id)
    else emit('tapBox', id)
  },
  onDrop: (item, point) => {
    const boxId = findBox(item.id, point)
    if (boxId !== null) emit('dropPiece', item.id, boxId)
  },
  // item は描画のたびに作り直すので、ID で同じ要素かを判定する
  itemKey: ({ kind, id }) => `${kind}-${id}`,
})

function pieceRect(pieceId: number): DOMRect | undefined {
  return boardElement.value?.querySelector(`[data-piece-id="${pieceId}"]`)?.getBoundingClientRect()
}

/** 品物の中心が point にあるときに入る箱。どの箱でもなければ null */
function findBox(pieceId: number, point: DragState<BoardItem>['point']): number | null {
  const origin = pieceRect(pieceId)
  if (!origin) return null
  const boxes = props.question.boxes.flatMap(({ id }) => {
    const element = boardElement.value?.querySelector(`[data-box-id="${id}"]`)
    return element ? [{ key: id, rect: element.getBoundingClientRect() }] : []
  })
  const finger = { x: point.x, y: point.y + DRAG_LIFT_PX }
  return resolveDropBox(point, finger, origin, boxes, DROP_MARGIN_PX)
}

function bind(kind: BoardItem['kind'], id: number) {
  return props.disabled ? {} : drag.handlers({ kind, id }, { draggable: kind === 'piece' })
}

/** 貼り紙に物の絵も入る（やさしい） */
const hasItemLabels = computed(() =>
  props.question.boxes.some(({ target }) => target.kind === 'item'),
)

const layoutStyle = computed(() => {
  const count = props.question.pieces.length
  const cols = count % FEW_COLUMNS === 0 ? FEW_COLUMNS : MANY_COLUMNS
  return {
    '--cols': cols,
    '--rows': Math.ceil(count / cols),
    '--cols-stacked': STACKED_COLUMNS,
    '--rows-stacked': Math.ceil(count / STACKED_COLUMNS),
    '--box-count': props.question.boxes.length,
    '--label-chars': hasItemLabels.value ? LABEL_CHARS_WITH_ICON : LABEL_CHARS,
  }
})
/** ドラッグ中の品物。大きさは元の場所に合わせる */
const ghost = computed(() => {
  const dragging = drag.dragging.value
  const piece = props.question.pieces.find(({ id }) => id === dragging?.item.id)
  const rect = dragging && pieceRect(dragging.item.id)
  if (!dragging || !piece || !rect) return null
  const { x, y } = dragging.point
  return {
    pieceId: piece.id,
    itemId: piece.itemId,
    boxId: findBox(piece.id, dragging.point),
    style: {
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%)`,
    },
  }
})
</script>

<template>
  <div ref="boardElement" class="item-sort-board" @contextmenu.prevent>
    <div class="area" :class="{ 'has-item-labels': hasItemLabels }" :style="layoutStyle">
      <div class="layout">
        <ul class="boxes" aria-label="はこ">
          <li
            v-for="box in question.boxes"
            :key="box.id"
            :data-box-id="box.id"
            v-bind="bind('box', box.id)"
          >
            <SortBoxCard
              :box="box"
              :contents="contentsOf(question, state, box.id)"
              :highlighted="ghost?.boxId === box.id"
              :awaiting="state.selected !== null && !disabled"
            />
          </li>
        </ul>

        <ul class="pieces" aria-label="しなもの">
          <!-- 箱に入った品物の場所はあけたままにし、残りの品物を動かさない -->
          <li v-for="piece in question.pieces" :key="piece.id" :data-piece-id="piece.id">
            <SortPiece
              v-if="!state.placed.includes(piece.id)"
              class="piece"
              :class="{ 'is-drag-source': piece.id === ghost?.pieceId }"
              :item-id="piece.itemId"
              :state="state.selected === piece.id ? 'selected' : 'idle'"
              v-bind="bind('piece', piece.id)"
            />
          </li>
        </ul>
      </div>
    </div>

    <!-- 大きさを測る入れ物（.area）の外に置く（中に置くと、画面に対する位置にならない Chrome があるため） -->
    <div v-if="ghost" class="ghost" :style="ghost.style" aria-hidden="true">
      <SortPiece :item-id="ghost.itemId" state="dragging" />
    </div>
  </div>
</template>

<style scoped>
.item-sort-board {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-self: stretch;
}

/*
 * 箱と品物の置き場所。大きさは残りの高さに合わせて決め、最小の高さは
 * 「品物を基準の大きさで並べた高さ」と「1 画面に収まる高さ」の小さいほうにする
 */
.area {
  --used-cols: var(--cols);
  --used-rows: var(--rows);
  --col-gap: var(--space-m);
  --box-gap: var(--space-m);
  --section-gap: var(--space-m);
  /* 箱の部分の高さ（品物の置き場所から引く分） */
  --boxes-height: var(--sort-box-height);
  /* 箱の枠線と内側の余白（左右の合計） */
  --box-inset: var(--space-m);

  flex: 1 0
    min(
      var(--boxes-height) + var(--section-gap) + var(--sort-piece-standard) * var(--used-rows) +
        var(--space-m) * (var(--used-rows) - 1),
      var(--board-max-height)
    );
  container-type: size;
}

.layout {
  --pieces-height: calc(100cqh - var(--boxes-height) - var(--section-gap));
  /* 上下の間隔。品物が基準の大きさで入らないときだけ詰める（1 段のときに 0 で割らないよう max を使う） */
  --row-gap: clamp(
    var(--board-gap-min),
    (var(--pieces-height) - var(--sort-piece-standard) * var(--used-rows)) /
      max(var(--used-rows) - 1, 1),
    var(--space-m)
  );
  --piece-height: clamp(
    var(--board-item-min),
    (var(--pieces-height) - var(--row-gap) * (var(--used-rows) - 1)) / var(--used-rows),
    var(--sort-piece-max-height)
  );
  --box-inner: calc(
    (100cqw - var(--box-gap) * (var(--box-count) - 1)) / var(--box-count) - var(--box-inset)
  );
  --label-size: max(
    var(--board-font-min),
    min(var(--font-size-sort-label), var(--box-inner) / var(--label-chars))
  );
  /* 1 つの箱に 4 個まで入る */
  --content-size: min(var(--sort-content-size), (var(--box-inner) - var(--space-s)) / 4);

  display: flex;
  flex-direction: column;
  gap: var(--section-gap);
  justify-content: center;
  height: 100%;
}

.boxes,
.pieces {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.boxes {
  --hit-area-extra: calc(var(--box-gap) * 0.3);

  flex-shrink: 0;
  grid-template-columns: repeat(var(--box-count), minmax(0, 1fr));
  gap: var(--box-gap);
  height: var(--boxes-height);
}

.pieces {
  /* 当たり判定の広げ方は、となりの品物と重ならない量まで */
  --hit-area-extra: calc(min(var(--row-gap), var(--col-gap)) * 0.3);

  grid-template-columns: repeat(var(--used-cols), minmax(0, 1fr));
  grid-auto-rows: var(--piece-height);
  gap: var(--row-gap) var(--col-gap);
}

/* ドラッグ中にスクロール・拡大させない（品物のまわりのすき間や箱からはスクロールできる） */
.piece {
  touch-action: none;
}

/* ドラッグ中、元の場所には何も見せない */
.is-drag-source {
  visibility: hidden;
}

.ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10;
  pointer-events: none;
}

/* 縦向き：品物を 2 列にする。箱の幅がせまいので、間と余白を詰めて貼り紙の文字を大きくする */
@media (orientation: portrait) {
  .area {
    --used-cols: var(--cols-stacked);
    --used-rows: var(--rows-stacked);
    --box-gap: var(--space-xs);
    --box-inset: var(--space-s);
  }
}

/* せまい画面：箱を縦に積む（「ぶんぼうぐ」が 3 等分の幅に入らないため） */
@media (max-width: 599px) {
  .area {
    --boxes-height: calc(
      var(--sort-box-height) * var(--box-count) + var(--box-gap) * (var(--box-count) - 1)
    );
    --col-gap: var(--board-gap-min);
    --box-gap: var(--board-gap-min);
    --section-gap: var(--space-s);
  }

  /* 貼り紙に絵も入る箱は 2 行にする */
  .area.has-item-labels {
    --sort-box-height: var(--sort-box-height-two-lines);
  }

  .layout {
    --label-size: var(--font-size-sort-label);
    --content-size: var(--sort-content-size);
  }

  .boxes {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(0, 1fr);
  }
}

/* 低い画面：箱を左に縦に積み、品物を右に並べる */
@media (max-height: 559px) {
  .area {
    --used-cols: var(--cols-stacked);
    --used-rows: var(--rows-stacked);
    --boxes-height: 0px;
    --section-gap: 0px;
    --col-gap: var(--board-gap-min);
    --box-gap: var(--board-gap-min);
  }

  .layout {
    --label-size: var(--font-size-sort-label);
    --content-size: var(--sort-content-size);

    flex-direction: row;
    align-items: center;
    gap: var(--space-s);
  }

  .boxes {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(0, 1fr);
    width: calc(var(--font-size-sort-label) * var(--label-chars) + var(--space-m));
    height: 100%;
  }

  .pieces {
    flex: 1;
  }
}

/* ヘッダーで低くなったタブレットの横向き：箱を左に縦に積み、品物は基準の端末と同じ列の数で右に並べる */
@media (orientation: landscape) and (min-width: 950px) and (max-height: 719px) {
  .area {
    --used-cols: var(--cols);
    --used-rows: var(--rows);
    --boxes-height: 0px;
    --section-gap: 0px;
    --col-gap: var(--space-m);
    --box-gap: var(--space-s);
  }

  .layout {
    --label-size: var(--font-size-sort-label);
    --content-size: var(--sort-content-size);

    flex-direction: row;
    align-items: center;
    gap: var(--space-m);
  }

  .boxes {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(0, 1fr);
    width: calc(var(--font-size-sort-label) * var(--label-chars) + var(--space-m));
    height: 100%;
  }

  .pieces {
    flex: 1;
  }
}
</style>
