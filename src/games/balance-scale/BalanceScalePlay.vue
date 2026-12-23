<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { DRAG_LIFT_PX, usePointerDrag } from '@/composables/usePointerDrag'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import { useTapGuard } from '@/composables/useTapGuard'
import type { Point } from '@/utils/pointer'
import BalanceBoard from './components/BalanceBoard.vue'
import BalancePiece from './components/BalancePiece.vue'
import {
  DROP_MARGIN_PX,
  createEmptyState,
  generateRun,
  isComplete,
  isCorrect,
  placeItem,
  resolvePan,
  returnToTray,
  toBalanceLevel,
  toggleSelect,
} from './logic'
import type { BalanceSide, BalanceState } from './types'

/**
 * - placing：物を皿に置いている
 * - correct：正解
 * - revealed：左右が逆で、傾きと輪で重いほうを見せている
 */
type Phase = 'placing' | 'correct' | 'revealed'

/** 指でさわれるもの。物だけがドラッグでき、皿と置き場はタップだけを受け付ける */
type Touchable =
  | { readonly kind: 'piece'; readonly itemId: string }
  | { readonly kind: 'pan'; readonly side: BalanceSide }
  | { readonly kind: 'tray' }

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateRun(toBalanceLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const state = ref<BalanceState>(createEmptyState())
const phase = ref<Phase>('placing')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const boardComponent = useTemplateRef<InstanceType<typeof BalanceBoard>>('boardComponent')
const boardArea = useTemplateRef<HTMLElement>('boardArea')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { locked } = useTapGuard()
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const decided = computed(() => phase.value !== 'placing')
/** 自動で進んだ直後は、続けてのタップで物を動かさないようにする */
const interactive = computed(() => !decided.value && !locked.value)

const drag = usePointerDrag<Touchable>({
  onTap: (target) => {
    if (interactive.value) tap(target)
  },
  onDrop: (target, point) => {
    if (interactive.value && target.kind === 'piece') {
      put(target.itemId, findPan(target.itemId, point))
    }
  },
  // 描画のたびに作り直すので、中身で同じものかを判定する
  itemKey: (target) => {
    if (target.kind === 'piece') return `piece-${target.itemId}`
    return target.kind === 'pan' ? `pan-${target.side}` : 'tray'
  },
})

const draggingItem = computed(() => {
  const target = drag.dragging.value?.item
  if (target?.kind !== 'piece') return undefined
  return current.value?.tray.find((item) => item.id === target.itemId)
})
const guide = computed(
  () => !decided.value && (draggingItem.value !== undefined || state.value.selected !== null),
)
/** 今離したら置かれる皿（離したときと同じ方法で決める） */
const hoveredPan = computed(() => {
  const point = drag.dragging.value?.point
  return point && draggingItem.value ? findPan(draggingItem.value.id, point) : null
})
const ghostStyle = computed(() => {
  const point = drag.dragging.value?.point
  return point ? { transform: `translate(${point.x}px, ${point.y}px) translate(-50%, -50%)` } : {}
})

/** 動かしている・選んでいる物が皿にあるとき、その ID（置き場の戻せる場所を示す） */
const returnableId = computed(() => {
  const itemId = draggingItem.value?.id ?? state.value.selected
  return itemId !== null && isOnPan(itemId) ? itemId : null
})

/** 読み上げだけに使う文（画面には出さない） */
const statusText = computed(() => {
  const question = current.value
  if (!question) return ''
  if (decided.value) return `おもいのは「${question.heavier.name}」です`
  const placed = question.tray.find((item) => isOnPan(item.id))
  return placed ? `${placed.name}を のせました` : ''
})

function isOnPan(itemId: string): boolean {
  return state.value.pans.left === itemId || state.value.pans.right === itemId
}

/** 動かしている物の中心の位置から、置く皿を決める */
function findPan(itemId: string, center: Point): BalanceSide | null {
  const trayPlace = answerRowElement.value?.querySelector(`[data-tray-item="${itemId}"]`)
  const origin = isOnPan(itemId) ? null : (trayPlace?.getBoundingClientRect() ?? null)
  const finger = { x: center.x, y: center.y + DRAG_LIFT_PX }
  // ほかの物がのっている皿は候補にしない（2 つの皿の間で離したとき、あいている皿に入るように）
  const pans = (boardComponent.value?.panRects() ?? []).filter(({ side }) => {
    const placed = state.value.pans[side]
    return placed === null || placed === itemId
  })
  return resolvePan(center, finger, origin, pans, DROP_MARGIN_PX)
}

function tap(target: Touchable): void {
  const { selected, pans } = state.value
  if (target.kind === 'piece') {
    state.value = toggleSelect(state.value, target.itemId)
  } else if (selected === null) {
    return
  } else if (target.kind === 'tray') {
    if (isOnPan(selected)) put(selected, null)
  } else if (pans[target.side] === null) {
    put(selected, target.side)
  }
}

/** 物を皿に置く（side が null なら置き場に戻す）。2 つとも置いたら、すぐに判定する */
function put(itemId: string, side: BalanceSide | null): void {
  const question = current.value
  if (!question) return
  state.value =
    side === null ? returnToTray(state.value, itemId) : placeItem(state.value, itemId, side)
  if (!isComplete(state.value)) return

  const correct = isCorrect(question, state.value)
  emit('answer', correct)
  phase.value = correct ? 'correct' : 'revealed'
  // てんびんと「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() => [boardArea.value, answerRowElement.value], { prefer: 'bottom' })
}

function bindPiece(itemId: string) {
  return interactive.value ? drag.handlers({ kind: 'piece', itemId }) : {}
}

function bindPan(side: BalanceSide) {
  return interactive.value ? drag.handlers({ kind: 'pan', side }, { draggable: false }) : {}
}

function bindTray() {
  return interactive.value ? drag.handlers({ kind: 'tray' }, { draggable: false }) : {}
}

function next(): void {
  if (!decided.value || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  state.value = createEmptyState()
  phase.value = 'placing'
}

// 正解したら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(
  () => phase.value === 'correct',
  next,
  () => decided.value,
)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    instruction="おもいのは みぎ、かるいのは ひだりへ"
    spaced
  >
    <div ref="boardArea" class="board-area" @contextmenu.prevent>
      <!-- 問題ごとに作り直し、最初から水平で出す（前の問題の傾きから戻る動きを見せない） -->
      <BalanceBoard
        :key="index"
        ref="boardComponent"
        :question="current"
        :state="state"
        :guide="guide"
        :hovered-pan="hoveredPan"
        :dragging-id="draggingItem?.id ?? null"
        :decided="decided"
        :bind-piece="bindPiece"
        :bind-pan="bindPan"
      />
      <p class="sr-only" role="status">{{ statusText }}</p>
    </div>

    <!-- 正誤の記号。△は、傾きと輪を見られるよう少しで消す -->
    <template #feedback>
      <AnswerFeedback v-if="phase === 'correct'" :correct="true" />
      <AnswerFeedback v-else-if="phase === 'revealed'" :correct="false" auto-hide />
    </template>

    <template #answer>
      <!-- 2 つとも置くまでは物の置き場、答えたら「次へ」に入れかえる -->
      <div ref="answerRowElement" class="answer-row" @contextmenu.prevent>
        <div v-if="!decided" class="tray" v-bind="bindTray()">
          <div
            v-for="item in current.tray"
            :key="item.id"
            class="tray-place"
            :class="{ 'is-returnable': item.id === returnableId }"
            :data-tray-item="item.id"
          >
            <BalancePiece
              :item="item"
              :state="state.selected === item.id ? 'selected' : 'idle'"
              :class="{ 'is-away': isOnPan(item.id) || item.id === draggingItem?.id }"
              v-bind="bindPiece(item.id)"
            />
          </div>
        </div>
        <BigButton v-else class="next" @press="next">{{ nextLabel }}</BigButton>
      </div>
      <div v-if="draggingItem" class="ghost" :style="ghostStyle" aria-hidden="true">
        <BalancePiece :item="draggingItem" state="dragging" />
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.board-area {
  align-self: stretch;
}

/* 置き場と「次へ」で同じ高さを取り、入れかえてもてんびんが動かないようにする */
.answer-row {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: calc(
    var(--balance-piece-size) + var(--font-size-balance-name) * var(--balance-name-line-height)
  );
}

.tray {
  display: flex;
  justify-content: center;
  gap: var(--balance-tray-gap);
}

/* 皿の物を戻せる場所。皿の案内と同じ点線で囲む（outline なので、出ても消えてもまわりは動かない） */
.tray-place.is-returnable {
  outline: var(--button-border-width) dashed var(--color-primary);
  border-radius: var(--button-radius);
  background: var(--color-card-selected-bg);
}

/* 物を皿に移したあと・ドラッグ中は、場所だけ残す（もう 1 つの物を動かさない） */
.is-away {
  visibility: hidden;
}

.ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10;
  pointer-events: none;
}

@media (max-width: 599px) {
  .answer-row > .next {
    width: 100%;
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
