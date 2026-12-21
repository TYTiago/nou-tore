<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { usePointerDrag } from '@/composables/usePointerDrag'
import type { Point } from '@/utils/pointer'
import { isInPool, resolveDropTarget, type DropPlace } from '../logic'
import type { BoardState, CardId, DropTarget, WordSortQuestion } from '../types'
import LetterCard from './LetterCard.vue'

/**
 * マスとカードの盤面。盤面を表示して操作を親に伝えるだけで、盤面は書き換えない。
 * 操作：カードのタップ（選ぶ／マスから戻す）、マスのタップ（選んだカードを入れる）、カードのドラッグ。
 */
const props = defineProps<{
  question: WordSortQuestion
  board: BoardState
  /** true のときは操作を受け付けない（判定後など） */
  disabled: boolean
}>()
const emit = defineEmits<{
  tapCard: [cardId: CardId]
  tapSlot: [slotIndex: number]
  dropCard: [cardId: CardId, target: DropTarget]
}>()

type BoardItem =
  { readonly kind: 'card'; readonly id: CardId } | { readonly kind: 'slot'; readonly index: number }

const boardElement = useTemplateRef<HTMLElement>('boardElement')

const drag = usePointerDrag<BoardItem>({
  onTap: (item) => {
    if (item.kind === 'card') emit('tapCard', item.id)
    else emit('tapSlot', item.index)
  },
  onDrop: (item, point) => {
    if (item.kind === 'card') emit('dropCard', item.id, findDropTarget(point))
  },
  // item は描画のたびに作り直すので、ID で同じ要素かを判定する
  itemKey: (item) => (item.kind === 'card' ? `card-${item.id}` : `slot-${item.index}`),
})

/**
 * 離した位置に最も合う置き場所。マスに加えてカード置き場の枠も候補にするので、
 * 元の場所の近くで離せばカード置き場に戻る（真上のマスに入ってしまわない）
 */
function findDropTarget(point: Point): DropTarget {
  const root = boardElement.value
  if (!root) return { kind: 'pool' }
  const places: DropPlace[] = []
  for (const element of root.querySelectorAll('[data-slot-index]')) {
    const index = Number(element.getAttribute('data-slot-index'))
    if (Number.isInteger(index)) {
      places.push({ target: { kind: 'slot', index }, rect: element.getBoundingClientRect() })
    }
  }
  for (const element of root.querySelectorAll('.pool-place')) {
    places.push({ target: { kind: 'pool' }, rect: element.getBoundingClientRect() })
  }
  // 枠の外でも、カード 1 枚分の距離までは最も近い場所に置く
  const maxDistance = places[0]?.rect.width ?? 0
  return resolveDropTarget(point, places, maxDistance)
}

function bind(item: BoardItem, draggable: boolean) {
  return props.disabled ? {} : drag.handlers(item, { draggable })
}

function textOf(cardId: CardId): string {
  return props.question.cards.find((card) => card.id === cardId)?.text ?? ''
}

const draggingCardId = computed(() => {
  const item = drag.dragging.value?.item
  return item?.kind === 'card' ? item.id : null
})

const ghostStyle = computed(() => {
  const point = drag.dragging.value?.point
  return point ? { transform: `translate(${point.x}px, ${point.y}px) translate(-50%, -50%)` } : {}
})
</script>

<template>
  <div
    ref="boardElement"
    class="word-sort-board"
    :class="{ 'is-disabled': disabled }"
    @contextmenu.prevent
  >
    <ol class="slots" aria-label="答えのマス">
      <li
        v-for="(cardId, index) in board.slots"
        :key="index"
        class="place slot"
        :data-slot-index="index"
        v-bind="bind({ kind: 'slot', index }, false)"
      >
        <LetterCard
          v-if="cardId !== null"
          :text="textOf(cardId)"
          state="placed"
          :class="{ 'is-drag-source': cardId === draggingCardId }"
          v-bind="bind({ kind: 'card', id: cardId }, true)"
        />
      </li>
    </ol>

    <ul class="pool" aria-label="カード">
      <li v-for="cardId in question.poolOrder" :key="cardId" class="place pool-place">
        <LetterCard
          v-if="isInPool(board, cardId)"
          :text="textOf(cardId)"
          :state="board.selected === cardId ? 'selected' : 'idle'"
          :class="{ 'is-drag-source': cardId === draggingCardId }"
          v-bind="bind({ kind: 'card', id: cardId }, true)"
        />
      </li>
    </ul>

    <div v-if="draggingCardId !== null" class="ghost" :style="ghostStyle" aria-hidden="true">
      <LetterCard :text="textOf(draggingCardId)" state="dragging" />
    </div>
  </div>
</template>

<style scoped>
.word-sort-board {
  display: flex;
  flex-direction: column;
  align-items: center;
  /* 40px：選んだカードの ▼ の印（持ち上がり分を含めて約 39px）が上のマスに重ならない間隔 */
  gap: calc(var(--space-xl) - var(--space-xs));
  /* ドラッグ中にスクロール・拡大させない */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.slots,
.pool {
  display: flex;
  gap: var(--space-button-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* マス・カード置き場の 1 枠（カードがないときは点線の枠だけが見える） */
.place {
  position: relative;
  display: flex;
  width: var(--card-size);
  height: var(--card-size);
}

.place::before {
  content: '';
  position: absolute;
  inset: 0;
  border: var(--button-border-width) dashed var(--color-card-border);
  border-radius: var(--button-radius);
  background: var(--color-slot-bg);
}

/* マスの当たり判定を見た目より広げる */
.slot::after {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--hit-area-extra));
}

/* マスに入ったカードは、マスの当たり判定より手前に出す（カードのタップがマスに取られないように） */
.place > .letter-card {
  z-index: 1;
}

/* カード置き場の空き枠は、マスと区別できるよう背景なしの細い点線にする（カードが戻る場所がわかるように） */
.pool-place::before {
  border-style: dotted;
  border-color: var(--color-disabled-border);
  background: transparent;
}

/* ドラッグ中、元の場所には空き枠だけを見せる */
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

.is-disabled .letter-card {
  cursor: default;
}
</style>
