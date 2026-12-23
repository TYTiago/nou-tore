<script lang="ts">
/** 選び直すときの△（autoHide）を見せておく時間 */
export const FEEDBACK_AUTO_HIDE_MS = 1500
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { usePlayTiming } from '@/composables/usePlayTiming'

/**
 * 正解／不正解の表示。QuestionFrame の feedback スロットに入れ、問題の真ん中に大きな記号（○・△）を重ねる。
 * 置き場所いっぱいに広がり、記号はその幅と高さの小さいほうに合わせて描く。
 * 「正解です」「おしい」などの文字は画面に出さない（読み上げだけ）。色だけでなく記号の形で正誤を伝える。
 * 正解を見せるときは、記号の下に正解の値だけを出す（answer）。
 * 記号が見えている間は、タイムアタックの時計を止める。
 * 見た目だけを変えたいとき（ふりがなを付けるなど）は answer と一緒に default スロットにも入れる。読み上げは answer を使う。
 */
const props = defineProps<{
  correct: boolean
  /** 記号の下に出す正解（例：「3時15分」）。式や盤に正解が出るゲームでは省略する */
  answer?: string
  /** 少しだけ見せて消す（1 回目の不正解で、選び直すとき） */
  autoHide?: boolean
}>()

const timing = usePlayTiming()
const visible = ref(true)
let releaseClock: (() => void) | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  releaseClock = timing?.hold()
  if (!props.autoHide) return
  hideTimer = setTimeout(() => {
    visible.value = false
    releaseClock?.()
  }, FEEDBACK_AUTO_HIDE_MS)
})

onBeforeUnmount(() => {
  clearTimeout(hideTimer)
  releaseClock?.()
})

const spokenText = computed(() => {
  if (props.correct) return '正解です'
  return props.answer ? `おしい！ 正解は「${props.answer}」です` : 'おしい！'
})
</script>

<template>
  <Transition name="answer-feedback">
    <div
      v-if="visible"
      class="answer-feedback"
      :class="[
        correct ? 'answer-feedback--correct' : 'answer-feedback--retry',
        { 'answer-feedback--with-answer': answer },
      ]"
      role="status"
    >
      <svg class="mark" viewBox="0 0 100 100" aria-hidden="true">
        <circle v-if="correct" cx="50" cy="50" r="42" />
        <polygon v-else points="50,9 93,86 7,86" />
      </svg>
      <span v-if="answer" class="answer" aria-hidden="true">
        <slot>{{ answer }}</slot>
      </span>
      <span class="sr-only">{{ spokenText }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.answer-feedback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  width: 100%;
  height: 100%;
  /* 下の問題や盤の操作をさまたげない */
  pointer-events: none;
  animation: answer-feedback-in var(--duration-feedback) ease-out;
}

.answer-feedback--correct {
  color: var(--color-correct);
}

.answer-feedback--retry {
  color: var(--color-retry);
}

/*
 * 線だけの記号にする。プリントに赤ペンで丸を付けたときのように、線が重なった所でも下の文字や式が透けて見えるよう、
 * 下の色とかけ合わせて描く（mix-blend-mode）。箱は幅いっぱいに取り、記号は縦横の比を保って真ん中に描く
 */
.mark {
  flex: 0 1 auto;
  width: 100%;
  height: var(--feedback-mark-size);
  min-height: 0;
  fill: none;
  stroke: currentcolor;
  stroke-width: 9;
  stroke-linejoin: round;
  mix-blend-mode: multiply;
}

.answer-feedback--with-answer .mark {
  height: var(--feedback-mark-size-with-answer);
}

.answer {
  max-width: 100%;
  padding: 0 var(--space-m);
  border: var(--button-border-width) solid currentcolor;
  border-radius: var(--button-radius);
  background: var(--color-surface);
  font-size: var(--font-size-question);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  white-space: nowrap;
}

/* 消えかけの間に次の記号が出ても、場所を取って次の記号を下に押し出さないようにする */
.answer-feedback-leave-active {
  position: absolute;
  inset: 0;
  transition: opacity var(--duration-feedback);
}

.answer-feedback-leave-to {
  opacity: 0;
}

@keyframes answer-feedback-in {
  from {
    opacity: 0;
    transform: scale(0.85);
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
