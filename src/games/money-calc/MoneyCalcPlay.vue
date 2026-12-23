<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import NumberAnswerBox from '@/components/NumberAnswerBox.vue'
import NumberKeypad from '@/components/NumberKeypad.vue'
import {
  SHORT_TABLET_QUERY,
  STACKED_LAYOUT_QUERY,
  useMediaQuery,
} from '@/composables/useMediaQuery'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import { parseDigits } from '@/utils/numberInput'
import PriceTag from './components/PriceTag.vue'
import MoneyBreakdown from './components/MoneyBreakdown.vue'
import {
  coinColumnsOf,
  evaluateAttempt,
  formatFormula,
  formatYen,
  generateQuestions,
  instructionOf,
  MAX_ANSWER_DIGITS,
  pieceKindsOf,
  toMoneyCalcLevel,
} from './logic'

/**
 * - answering：1 回目を入れている
 * - retry：1 回目の不正解のあと、入れ直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解と式を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toMoneyCalcLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** こたえ欄の数字（空文字は未入力） */
const input = ref('')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
/** 縦向き・幅 949px 以下では、こたえ欄をテンキーの上に出す（横に並べるときは下の段に出す） */
const isStacked = useMediaQuery(STACKED_LAYOUT_QUERY)
const isShortTablet = useMediaQuery(SHORT_TABLET_QUERY)
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
/** 正誤が決まった（テンキーを押せなくし、「次へ」を出す） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')
/**
 * 硬貨の絵を横に並べる枚数（1 問の中で硬貨の大きさをそろえる）。横向きは 2 段まで。
 * 縦に並べる画面では、値札の高さを抑えるため 1 段にする
 */
const coinColumns = computed(() => {
  const question = current.value
  if (!question) return 0
  return isStacked.value ? pieceKindsOf(question) : coinColumnsOf(question)
})
/**
 * 計算の式を、下の段のこたえ欄と入れかえて出す（低い画面では、値札の下に式の入る高さがないため）
 */
const showsFormulaInAnswerRow = computed(
  () => phase.value === 'revealed' && isShortTablet.value && !isStacked.value,
)
const canSubmit = computed(() => !decided.value && parseDigits(input.value) !== null)

function submit(): void {
  const question = current.value
  const value = parseDigits(input.value)
  if (!question || decided.value || value === null) return
  const outcome = evaluateAttempt(question, value, attempt.value)
  // 正答数は 1 回目の回答で数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', outcome.kind === 'correct')

  if (outcome.kind === 'correct') {
    phase.value = 'correct'
  } else if (outcome.kind === 'retry') {
    phase.value = 'retry'
    attempt.value++
    // 入れ直せるよう、こたえ欄を空に戻す
    input.value = ''
  } else {
    phase.value = 'revealed'
  }
  // 正誤の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）。
  // 一緒に入らないときは、やり直しなら正誤の記号（上）を、正誤が決まったら「次へ」（下）を優先して見せる
  void reveal(() => [feedbackElement.value, answerRowElement.value], {
    prefer: outcome.kind === 'retry' ? 'top' : 'bottom',
  })
}

function next(): void {
  if (!decided.value || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  attempt.value = 1
  phase.value = 'answering'
  input.value = ''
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
    :instruction="instructionOf(current)"
    spaced
  >
    <div class="stage">
      <div class="problem">
        <template v-if="current.kind === 'total'">
          <PriceTag
            v-for="item in current.items"
            :key="item.name"
            :item="item"
            :coin-columns="coinColumns"
          />
        </template>
        <template v-else>
          <PriceTag :item="current.item" :coin-columns="coinColumns" />
          <div class="paid">
            <MoneyBreakdown :amount="current.paid" :columns="coinColumns" />
            <span class="paid-amount">{{ formatYen(current.paid) }}</span>
            <span class="paid-text">を だしました</span>
          </div>
        </template>
      </div>

      <!-- 2 回とも不正解のときは、計算の式も出す -->
      <p v-if="phase === 'revealed' && !showsFormulaInAnswerRow" class="formula">
        {{ formatFormula(current) }}
      </p>

      <NumberAnswerBox
        v-if="isStacked"
        class="answer-box"
        :value="input"
        unit="円"
        :max-digits="MAX_ANSWER_DIGITS"
      />

      <NumberKeypad
        v-model="input"
        class="keypad"
        :max-digits="MAX_ANSWER_DIGITS"
        :disabled="decided"
      />

      <!-- 正誤の記号。テンキーにかからないよう、中央の枠全体ではなく問題（左の列）の真ん中に重ねる。
           テンキーのボタンより上に描くよう、テンキーのあとに置く。
           2 回とも不正解のときは、記号の下に正解の金額を出す -->
      <div ref="feedbackElement" class="feedback">
        <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
        <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
        <AnswerFeedback
          v-else-if="phase === 'revealed'"
          :correct="false"
          :answer="formatYen(current.answer)"
        />
      </div>
    </div>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <p v-if="showsFormulaInAnswerRow" class="formula">{{ formatFormula(current) }}</p>
        <NumberAnswerBox
          v-else-if="!isStacked"
          class="answer-box"
          :value="input"
          unit="円"
          :max-digits="MAX_ANSWER_DIGITS"
        />
        <BigButton v-if="decided" class="action" @press="next">{{ nextLabel }}</BigButton>
        <BigButton v-else variant="accent" class="action" :disabled="!canSubmit" @press="submit">
          こたえる
        </BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
/*
 * 問題と計算の式（左）、テンキー（右）。左の列の高さはテンキーより低いので、式が出ても何も動かない。
 * 問題は上に寄せる（上から下へ読む順）
 */
.stage {
  display: grid;
  flex: 1;
  grid-template-areas:
    'problem keypad'
    'formula keypad';
  grid-template-columns: minmax(0, 1fr) var(--keypad-width);
  grid-template-rows: auto 1fr;
  align-self: stretch;
  gap: var(--space-m);
}

.problem {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-m);
  grid-area: problem;
}

/*
 * 値札 2 枚（または値札と出したお金）で左の列を半分ずつ使う。硬貨の絵は置き場所の幅で大きさが決まるため、
 * 幅を内容で決めない。名前・値段が入らないほどせまいとき（スマホ）は折り返して 1 枚ずつ並べる
 */
.problem > * {
  flex: 1 1 0;
}

.paid {
  display: flex;
  flex-direction: column;
  align-items: center;
  /* 値札の枠と内側の余白の幅とそろえ、絵の大きさを値札とそろえる */
  padding: calc(var(--space-xs) + var(--button-border-width));
  color: var(--color-text);
}

.paid-amount {
  font-size: var(--font-size-money);
  white-space: nowrap;
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.paid-text {
  font-size: var(--font-size-body);
}

.formula {
  grid-area: formula;
  /* 左の列の下に寄せ、真ん中に重ねる正誤の記号とかさならないようにする */
  align-self: end;
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  text-align: center;
  /* 「120円 ＋」の途中など、数字と「円」の間で折り返さない */
  word-break: keep-all;
}

/*
 * 左の列（問題と計算の式）に重ねる。記号は、この置き場所の幅と高さの小さいほうに合わせて描く。
 * 下の問題の色とかけ合わせて描くため z-index は付けず、position でテンキー（あとに置いた）より上に描く
 */
.feedback {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  grid-column: 1;
  grid-row: 1 / -1;
  place-self: stretch;
  /* 記号の大きさで左の列の高さを広げない */
  contain: size;
  pointer-events: none;
}

.stage > .answer-box {
  grid-area: answer-box;
  justify-self: center;
}

.keypad {
  grid-area: keypad;
  align-self: center;
}

/* 下の段：中央の枠と同じ 2 列にし、こたえ欄（左の列の右寄せ）と「こたえる」（テンキーと同じ幅）を並べる */
.answer-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--keypad-width);
  align-items: center;
  gap: var(--space-m);
  width: 100%;
  /* 列を中央の枠の内側にそろえる */
  padding-inline: calc(var(--question-padding) + var(--button-border-width));
}

.answer-row > .answer-box {
  justify-self: end;
}

/* 下の段の式は、こたえ欄と同じ左の列に置く */
.answer-row > .formula {
  grid-area: auto;
  align-self: center;
}

.answer-row > .action {
  grid-column: 2;
  width: 100%;
  min-width: auto;
}

/*
 * 縦向き・幅 949px 以下：上から「問題 → こたえ欄 → テンキー → 計算の式」の 1 列にする。
 * 計算の式をテンキーの下に置き、判定のあとにテンキーが下にずれないようにする。
 * こたえ欄の置き場所は STACKED_LAYOUT_QUERY（useMediaQuery.ts）で切りかえるので、条件を変えるときは両方を直す
 */
@media (orientation: portrait), (max-width: 949px) {
  .stage {
    grid-template-areas:
      'problem'
      'answer-box'
      'keypad'
      'formula';
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: none;
    justify-items: center;
  }

  .problem,
  .formula {
    justify-self: stretch;
  }

  .answer-row {
    display: flex;
    justify-content: center;
    padding-inline: 0;
  }

  .answer-row > .action {
    width: min(100%, var(--stacked-button-max-width));
  }
}

/* ヘッダーで低くなったタブレットの横向き：値札 2 枚が横に並ぶよう、間を詰める */
@media (orientation: landscape) and (min-width: 950px) and (max-height: 719px) {
  .problem {
    gap: var(--space-xs);
  }

  .stage {
    row-gap: 0;
  }
}
</style>
