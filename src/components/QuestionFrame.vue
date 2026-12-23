<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import BigButton from './BigButton.vue'
import TimeBar from './TimeBar.vue'
import { useGameSession } from '@/composables/useGameSession'
import { usePlayTiming } from '@/composables/usePlayTiming'
import { useQuestionProgress } from '@/composables/useQuestionProgress'

/**
 * 問題の枠。プリントのように上から下へ並べる。基準の端末では 1 問を 1 画面に収め、
 * 収まらない画面（スマホなど）では高さが伸びて、画面全体をスクロールする。
 * 上：問題番号と指示文（右端に「やめる」）→ 中央：問題（default スロット）→ 下：回答（answer スロット）
 * 正誤の表示（AnswerFeedback）は feedback スロットに入れる。中央の枠の真ん中に重ねて出す。
 * 指示文の下に短い補足（見つけた数など）を出すときは note スロットに入れる。
 * 「おまかせ」の中では、「やめる」の左に「とばす」を出す。
 * 時間制限のあるモードでは、上の段と問題の間に残り時間の帯（TimeBar）を重ねて出す。
 * 縦向き・幅 949px 以下では上の段を 2 行（問題番号とやめる／指示文）にする（横 1 行に入らないため）。
 */
const props = defineProps<{
  /** 何問目か（1 から） */
  current: number
  total: number
  /** 指示文（例：「答えをえらんでください」） */
  instruction: string
  /** 指示文を分かち書き（ことばの間に空白）で書いたとき true。空白の所だけで改行する */
  spaced?: boolean
  /**
   * この文が入る高さを、指示文の場所に先に取っておく。
   * 途中で指示文が変わるゲームで、いちばん長い文を渡すと、行数が変わっても問題の位置が動かない
   */
  reserveInstruction?: string
  /** 絵などを画面の幅いっぱいに見せたいとき true。問題の白い枠をなくし、まわりの余白を最小限にする */
  wide?: boolean
  /** 指示文を画面に出さず、読み上げだけにする（見れば遊び方がわかり、問題を大きく見せたいとき） */
  hideInstruction?: boolean
}>()

const session = useGameSession()
const progress = useQuestionProgress()
const timing = usePlayTiming()
const showsTotal = timing?.showsTotal ?? true
const timeRatio = computed(() => timing?.remainingRatio.value ?? null)
/** 画面に出す問題番号（「おまかせ」の中では、おまかせ全体の番号） */
const shown = computed(() => progress?.value ?? { current: props.current, total: props.total })

// 問題が画面に出ている間だけ、タイムアタックの時計を進める
let detachFrame: (() => void) | undefined
onMounted(() => {
  detachFrame = timing?.attachFrame()
})
onBeforeUnmount(() => detachFrame?.())

// 次の問題に進んだら、いちばん上から表示する（なめらかなスクロールにしない）
watch(
  () => props.current,
  () => window.scrollTo({ top: 0, behavior: 'instant' }),
)
</script>

<template>
  <div
    class="question-frame"
    :class="{ 'question-frame--no-answer': !$slots.answer, 'question-frame--wide': wide }"
  >
    <header class="header" :class="{ 'header--skip': progress?.skip }">
      <p class="number">
        <span v-if="showsTotal" class="sr-only">全部で{{ shown.total }}問のうち</span
        >{{ shown.current }}問目
        <span v-if="showsTotal" class="total" aria-hidden="true">／ {{ shown.total }}問</span>
      </p>
      <div class="instruction-area" :class="{ 'instruction-area--note': $slots.note }">
        <h1
          class="instruction"
          :class="{
            'instruction--spaced': spaced,
            'instruction--reserved': reserveInstruction,
            'sr-only': hideInstruction,
          }"
        >
          <template v-if="reserveInstruction">
            <span class="instruction-text">{{ instruction }}</span>
            <span class="instruction-reserve" aria-hidden="true">{{ reserveInstruction }}</span>
          </template>
          <template v-else>{{ instruction }}</template>
        </h1>
        <slot name="note" />
      </div>
      <!-- 「やめる」の左に置くボタン（下の段をなくして、問題を大きく見せたいとき） -->
      <div v-if="$slots.actions" class="actions">
        <slot name="actions" />
      </div>
      <BigButton
        v-if="progress?.skip"
        variant="secondary"
        class="header-button skip"
        @press="progress.skip()"
      >
        とばす
      </BigButton>
      <BigButton
        v-if="session"
        variant="secondary"
        class="header-button quit"
        @press="session.requestQuit()"
      >
        やめる
      </BigButton>
      <TimeBar v-if="timeRatio !== null" class="time-bar" :ratio="timeRatio" />
    </header>

    <main class="question">
      <slot />
      <!-- 正誤の表示。問題の真ん中に重ね、下の問題や盤の操作はさまたげない -->
      <div class="feedback-layer">
        <slot name="feedback" />
      </div>
    </main>

    <section v-if="$slots.answer" class="answer">
      <slot name="answer" />
    </section>
  </div>
</template>

<style scoped>
.question-frame {
  display: grid;
  /* 列は画面の幅より広げない（長いことばも枠の中で折り返す） */
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  gap: var(--frame-gap);
  min-height: 100svh;
  padding: var(--space-page-y) var(--space-page-x);
}

/* まわりの余白と問題の白い枠をなくし、その分も問題に使う */
.question-frame--wide {
  --space-page-x: var(--space-xs);
  --space-page-y: var(--space-xs);
  --frame-gap: var(--space-xs);
  --question-padding: 0px;
}

.question-frame--wide > .question {
  background: none;
  border: none;
  border-radius: 0;
}

/* 下の段がないときは、その分も問題に使う */
.question-frame--no-answer {
  grid-template-rows: auto 1fr;
}

.header {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-m);
}

/* 上の段と問題の枠の間のすき間に重ねる（行を増やさず、問題の大きさを変えない） */
.time-bar {
  position: absolute;
  z-index: 1;
  top: calc(100% + var(--time-bar-offset));
  right: 0;
  left: 0;
}

.number {
  flex-shrink: 0;
  padding: var(--frame-number-padding-y) var(--frame-header-padding-x);
  border-radius: var(--button-radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: var(--font-size-frame-header);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  white-space: nowrap;
}

.instruction-area {
  flex: 1;
}

/* 指示文と補足。横 1 行に入らなければ、補足を下の行に送る */
.instruction-area--note {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: var(--frame-header-padding-x);
}

.instruction {
  /* ことばの途中で改行しない（例：「こ／とば」） */
  word-break: auto-phrase;
  font-size: var(--font-size-frame-header);
  line-height: 1.2;
}

/* 分かち書きの指示文は、空白の所だけで改行する（「と／どけてください」のように切れないように） */
.instruction--spaced {
  word-break: keep-all;
}

/* 指示文と、高さを取っておくための見えない文を、同じ場所に重ねる（高いほうに合わせて高さが決まる） */
.instruction--reserved {
  display: grid;
  align-items: center;
}

.instruction-text,
.instruction-reserve {
  grid-area: 1 / 1;
}

.instruction-reserve {
  visibility: hidden;
}

.actions {
  flex-shrink: 0;
}

.header-button {
  flex-shrink: 0;
}

/* BigButton の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる）。
   見た目を小さくした分、当たり判定は広げておく */
.header > .header-button {
  --hit-area-extra: var(--space-xs);

  min-width: auto;
  min-height: var(--frame-header-height);
  padding: 0 var(--frame-header-padding-x);
  font-size: var(--font-size-frame-header);
  white-space: nowrap;
}

.question {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--question-gap);
  padding: var(--question-padding);
  background: var(--color-surface);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
}

/*
 * 正誤の記号の置き場所（中央の枠の内側いっぱい）。中身は縦横いっぱいに広げる。
 * 記号を下の問題の色とかけ合わせて描くため、z-index などで重なりの層を分けない
 * （中央の枠の最後の子なので、何もしなくても問題の上に描かれる）
 */
.feedback-layer {
  position: absolute;
  inset: 0;
  display: grid;
  /* 記号の大きさで行が伸びて、枠の外にはみ出さないようにする */
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  padding: var(--question-padding);
  pointer-events: none;
}

/* 消えかけの記号（AnswerFeedback）を、この中に重ねて置く */
.feedback-layer > :slotted(*) {
  position: relative;
}

.answer {
  display: flex;
  align-items: center;
  justify-content: center;
  /* ボタンの押下時の沈み込みと当たり判定の分だけ余裕を持たせる */
  min-height: calc(var(--button-min-height) + var(--answer-extra));
}

@media (orientation: portrait), (max-width: 949px) {
  .header {
    display: grid;
    grid-template-columns: auto 1fr auto auto;
    grid-template-areas:
      'number actions skip quit'
      'instruction instruction instruction instruction';
    row-gap: var(--space-s);
  }

  .number {
    grid-area: number;
  }

  .instruction-area {
    grid-area: instruction;
  }

  .actions {
    grid-area: actions;
    justify-self: end;
  }

  .question-frame--wide > .header {
    row-gap: var(--space-xs);
  }

  .skip {
    grid-area: skip;
  }

  .quit {
    grid-area: quit;
  }

  /* 「とばす」も並ぶときは、問題番号との間を詰める（ボタン同士の間隔 24px は保つ） */
  .header--skip {
    column-gap: 0;
  }

  .header--skip > .skip {
    margin-inline: var(--space-m);
  }
}

/* 「／ 10問」を 2 行目に下げ、問題番号とやめるが幅 360px に並ぶようにする */
@media (max-width: 599px) {
  .number {
    padding: var(--space-xs) var(--space-s);
    text-align: center;
  }

  .total {
    display: block;
  }

  /* 「とばす」も並ぶときは、余白を詰めて幅 360px に入れる */
  .header--skip > .number {
    padding-inline: var(--space-xs);
  }

  .header--skip > .header-button {
    padding-inline: var(--space-xs);
  }

  .header--skip > .skip {
    margin-inline-start: var(--space-xs);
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
