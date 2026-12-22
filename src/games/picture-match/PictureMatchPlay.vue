<script setup lang="ts">
import {
  computed,
  onScopeDispose,
  ref,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useGameSession } from '@/composables/useGameSession'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import PictureMatchBoard from './components/PictureMatchBoard.vue'
import {
  INSTRUCTION_FLIP,
  INSTRUCTION_MEMORIZE,
  LEVEL_SETTINGS,
  MEMORIZE_LOCK_MS,
  MISMATCH_SHOW_MS,
} from './constants'
import {
  cardViews,
  closeOpenCards,
  flipCard,
  generateQuestions,
  initialState,
  toPictureMatchLevel,
} from './logic'
import type { CardView, MatchState } from './types'

/**
 * - memorizing：全部の絵を見ておぼえている（「おぼえた」を待つ）
 * - flipping：めくっている
 * - cleared：全部そろった
 */
type Phase = 'memorizing' | 'flipping' | 'cleared'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const level = toPictureMatchLevel(props.level)
const { cols, rows } = LEVEL_SETTINGS[level]
const questions = generateQuestions(level, props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const phase = ref<Phase>('memorizing')
const state = ref<MatchState>(initialState())
/** 「おぼえた」を押せるか */
const canStart = ref(false)
/** めくった結果の読み上げ */
const announcement = ref('')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const session = useGameSession()
const boardComponent = useTemplateRef<ComponentPublicInstance>('boardComponent')
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const instruction = computed(() =>
  phase.value === 'memorizing' ? INSTRUCTION_MEMORIZE : INSTRUCTION_FLIP,
)
/** ちがう絵の 2 まいを見せている */
const showingMismatch = computed(() => phase.value === 'flipping' && state.value.open.length === 2)
const views = computed<CardView[]>(() => {
  const question = current.value
  if (!question) return []
  if (phase.value === 'memorizing') return question.cards.map(() => 'open')
  return cardViews(question, state.value)
})

/** 盤の要素（コンポーネントの外側の要素） */
function boardElement(): Element | null {
  const el: unknown = boardComponent.value?.$el
  return el instanceof Element ? el : null
}

let startTimer: ReturnType<typeof setTimeout> | undefined
watch(
  index,
  () => {
    canStart.value = false
    clearTimeout(startTimer)
    startTimer = setTimeout(() => {
      canStart.value = true
    }, MEMORIZE_LOCK_MS)
  },
  { immediate: true },
)

// ちがう絵は、少し見せてから裏に戻す。「やめる」の確認の裏で戻して見のがさないよう、出ている間は止める
let closeTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => showingMismatch.value && !(session?.paused.value ?? false),
  (waiting) => {
    clearTimeout(closeTimer)
    if (!waiting) return
    closeTimer = setTimeout(() => {
      state.value = closeOpenCards(state.value)
      // 次に同じ 2 まいをめくっても、もう一度読み上げられるようにする
      announcement.value = ''
    }, MISMATCH_SHOW_MS)
  },
)

onScopeDispose(() => {
  clearTimeout(startTimer)
  clearTimeout(closeTimer)
})

/** 「おぼえた」：全部を裏に返して、めくり始める */
function start(): void {
  if (phase.value !== 'memorizing') return
  phase.value = 'flipping'
  // 盤の一部が画面の外なら、全体が見える所まで動かす（スマホなど）
  void reveal(() => [boardElement()], { instant: true })
}

/** めくった結果を読み上げの文にする（全部そろったときは AnswerFeedback が読み上げる） */
function describeFlip(kind: 'opened' | 'matched' | 'mismatched', names: readonly string[]): string {
  if (kind === 'matched') return `${names[0]}が そろいました`
  return kind === 'mismatched' ? `${names.join('と ')} でした` : (names[0] ?? '')
}

function onFlip(cardId: number): void {
  const question = current.value
  if (!question || phase.value !== 'flipping') return
  const flippedIds = [...state.value.open, cardId]
  const result = flipCard(question, state.value, cardId)
  if (result.kind === 'ignored') return
  state.value = result.state
  if (result.kind !== 'cleared') {
    const names = flippedIds.map((id) => question.cards[id]?.item.name ?? '')
    announcement.value = describeFlip(result.kind, names)
    return
  }
  announcement.value = ''
  phase.value = 'cleared'
  // クリアは 1 問につき 1 回だけ通知する（絵あわせには不正解がない）
  emit('answer', true)
  // 正解の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() => [feedbackElement.value, answerRowElement.value], { prefer: 'bottom' })
}

function next(): void {
  if (phase.value !== 'cleared' || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  state.value = initialState()
  phase.value = 'memorizing'
}

// 全部そろったら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(() => phase.value === 'cleared', next)
</script>

<template>
  <!-- 指示文が変わっても上の段の高さを変えない（カードの位置が動くと、おぼえた場所がずれて見えるため） -->
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="instruction"
    :reserve-instruction="INSTRUCTION_FLIP"
    spaced
  >
    <PictureMatchBoard
      :key="index"
      ref="boardComponent"
      :cards="current.cards"
      :views="views"
      :cols="cols"
      :rows="rows"
      :interactive="phase === 'flipping' && !showingMismatch"
      @flip="onFlip"
    />
    <p class="sr-only" role="status">{{ announcement }}</p>

    <!-- 正解の記号（○） -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'cleared'" :correct="true" />
      </div>
    </template>

    <template #answer>
      <!-- めくっている間は何も出さない（answer スロットの高さは QuestionFrame が取っておく） -->
      <BigButton
        v-if="phase === 'memorizing'"
        class="start"
        variant="accent"
        :disabled="!canStart"
        @press="start"
      >
        おぼえた
      </BigButton>
      <div v-else-if="phase === 'cleared'" ref="answerRowElement">
        <BigButton class="next" @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
