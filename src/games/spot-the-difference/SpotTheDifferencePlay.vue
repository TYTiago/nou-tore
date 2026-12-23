<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { NARROW_SCREEN_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import SpotPictures from './components/SpotPictures.vue'
import {
  COUNT_LABEL,
  FOUND_LABEL,
  FRAME_INSTRUCTION,
  REVEAL_CANCEL_LABEL,
  REVEAL_CONFIRM_LABEL,
  REVEAL_CONFIRM_MESSAGE,
  REVEAL_LABEL,
} from './constants'
import { evaluateTap, formatDifferenceCount, generateQuestions, toSpotLevel } from './logic'
import type { RelativePoint } from './types'

/**
 * - searching：ちがいをさがしている
 * - cleared：ぜんぶ見つけた
 * - revealed：「こたえを 見る」で答えを見た
 */
type Phase = 'searching' | 'cleared' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toSpotLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const total = computed(() => current.value?.differences.length ?? 0)
const foundIds = ref<readonly string[]>([])
const phase = ref<Phase>('searching')
const confirmOpen = ref(false)
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

/**
 * ボタンを上の段（「やめる」の左）に置き、下の段の高さを絵に使う。
 * せまい画面（スマホの縦向き）では上の段に入らないので、下の段に置く
 */
const isNarrow = useMediaQuery(NARROW_SCREEN_QUERY)

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)

/** 正誤の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど） */
function revealResult(): void {
  void reveal(() => [feedbackElement.value, answerRowElement.value], { prefer: 'bottom' })
}

function onTap(point: RelativePoint): void {
  const puzzle = current.value
  if (!puzzle || phase.value !== 'searching') return
  const result = evaluateTap(puzzle, foundIds.value, point)
  // ちがいではない所・見つけたちがいを押したときは何もしない
  if (result.kind !== 'found') return
  foundIds.value = result.foundIds
  if (result.cleared) {
    phase.value = 'cleared'
    // 1 問につき 1 回だけ通知する（ぜんぶ見つけたらクリア）
    emit('answer', true)
    revealResult()
  }
}

function confirmReveal(): void {
  confirmOpen.value = false
  if (phase.value !== 'searching') return
  phase.value = 'revealed'
  // 答えを見た問題はクリアに入れない
  emit('answer', false)
  revealResult()
}

function next(): void {
  if (phase.value === 'searching' || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  foundIds.value = []
  phase.value = 'searching'
}

// クリアしたら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(
  () => phase.value === 'cleared',
  next,
  () => phase.value === 'cleared' || phase.value === 'revealed',
)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :class="{ 'compact-header': !isNarrow }"
    :current="index + 1"
    :total="questions.length"
    :instruction="FRAME_INSTRUCTION"
    spaced
    wide
    hide-instruction
  >
    <!-- 絵の高さを取るため、上の段に置く。見つけるたびに読み上げる -->
    <template #note>
      <p class="count" aria-live="polite">
        <span class="count-item">
          {{ COUNT_LABEL }} <strong class="count-number">{{ formatDifferenceCount(total) }}</strong>
        </span>
        <span class="count-item">
          {{ FOUND_LABEL }} <strong class="count-number">{{ foundIds.length }}</strong> /
          {{ total }}
        </span>
      </p>
    </template>

    <!-- 問題ごとに作り直す -->
    <SpotPictures
      :key="index"
      :puzzle="current"
      :found-ids="foundIds"
      :revealed="phase === 'revealed'"
      :disabled="phase !== 'searching'"
      @tap="onTap"
    />

    <!-- ぜんぶ見つけた ○。答えを見たときは △ を出さない（絵に重なって点線の印が見にくくなるため。
         答えを見るのは自分で選んだことで、不正解ではない。2026-12-22 ユーザー決定） -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'cleared'" :correct="true" />
      </div>
    </template>

    <template v-if="!isNarrow" #actions>
      <div ref="answerRowElement" class="header-actions">
        <BigButton
          v-if="phase === 'searching'"
          variant="secondary"
          class="header-action"
          @press="confirmOpen = true"
        >
          {{ REVEAL_LABEL }}
        </BigButton>
        <BigButton v-else class="header-action" @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>

    <template v-else #answer>
      <div ref="answerRowElement" class="answer-row">
        <BigButton v-if="phase === 'searching'" variant="secondary" @press="confirmOpen = true">
          {{ REVEAL_LABEL }}
        </BigButton>
        <BigButton v-else @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>

  <ConfirmDialog
    :open="confirmOpen"
    :message="REVEAL_CONFIRM_MESSAGE"
    :confirm-label="REVEAL_CONFIRM_LABEL"
    :cancel-label="REVEAL_CANCEL_LABEL"
    @confirm="confirmReveal"
    @cancel="confirmOpen = false"
  />
</template>

<style scoped>
/* 絵を大きく見せるため、上の段を約半分の高さにする（せまい画面では変えない） */
.compact-header {
  --frame-header-height: var(--frame-header-height-compact);
  --font-size-frame-header: var(--font-size-frame-header-compact);
  --frame-number-padding-y: 0px;
  --frame-header-padding-x: var(--space-s);
}

.count {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: var(--space-s);
  font-size: var(--font-size-frame-header);
  line-height: 1.2;
}

.count-item {
  white-space: nowrap;
}

/* 絵の高さを取るため、文字の大きさは本文のまま太くするだけにする */
.count-number {
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
}

/* 行の高さの分だけ上の段が高くならないようにする */
.header-actions {
  display: flex;
}

/* BigButton の大きさを上書きし、「やめる」とそろえる */
.header-actions > .header-action {
  /* 「こたえを 見る」と「次へ」を入れかえても、幅と指示文の折り返しが変わらないようにする（6.5 文字分） */
  min-width: calc(6.5em + (var(--space-s) + var(--button-border-width)) * 2);
  min-height: var(--frame-header-height);
  padding: 0 var(--space-s);
  font-size: var(--font-size-frame-header);
}

.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}
</style>
