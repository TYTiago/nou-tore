<script setup lang="ts">
import { computed } from 'vue'
import { OPERATOR_READINGS, OPERATOR_SYMBOLS } from '../logic'
import type { AddSubQuestion } from '../types'

/**
 * 式の表示（例：「8 ＋ 7 ＝ ？」）。表示だけで、判定は行わない。
 * 数字・記号・「＝」はすべて同じ文字サイズ・太さにし、足し算と引き算を見まちがえないようにする。
 */
const props = defineProps<{
  question: AddSubQuestion
  /** true なら「？」を答えに置きかえる（判定後） */
  revealed: boolean
}>()

/** 読み上げ用（例：「8 たす 7 は」、判定後は「8 たす 7 は 15」） */
const label = computed(() => {
  const { left, operator, right, answer } = props.question
  const reading = `${left} ${OPERATOR_READINGS[operator]} ${right} は`
  return props.revealed ? `${reading} ${answer}` : reading
})
</script>

<template>
  <p class="add-sub-equation" role="img" :aria-label="label">
    <span>{{ question.left }}</span>
    <span>{{ OPERATOR_SYMBOLS[question.operator] }}</span>
    <span>{{ question.right }}</span>
    <!-- 「＝」と答えの枠は離さない（せまい画面で折り返すときは「＝」の前で折り返す） -->
    <span class="answer-part">
      <span>＝</span>
      <span class="answer-box" :class="{ 'is-revealed': revealed }">
        {{ revealed ? question.answer : '？' }}
      </span>
    </span>
  </p>
</template>

<style scoped>
.add-sub-equation {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  font-size: var(--font-size-equation);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
}

/* 答えの枠。判定前は点線で「ここが答え」とわかるようにし、判定後は同じ大きさの実線の枠に答えを入れる（式がずれないように） */
.answer-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* 2 けたの答えが枠に詰まらずに入る幅 */
  width: 1.8em;
  border: var(--button-border-width) dashed var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-slot-bg);
}

.answer-part {
  display: flex;
  align-items: center;
  gap: inherit;
}

.answer-box.is-revealed {
  border-style: solid;
  background: var(--color-surface);
}

/*
 * せまい画面：間と答えの枠を狭くし、「45 ＋ 38 ＝ ？」が幅 360px に入るようにする。
 * 端末の文字の形によって入らないときは、「＝」の前で 2 行に折り返す（問題文の大きさは下げない）
 */
@media (max-width: 599px) {
  .add-sub-equation {
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-xs);
  }

  .answer-box {
    width: 1.5em;
  }
}
</style>
