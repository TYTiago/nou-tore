<script setup lang="ts">
import { computed } from 'vue'
import { OPERATOR_READINGS, OPERATOR_SYMBOLS } from '../logic'
import type { CalcSignQuestion } from '../types'

/**
 * 式の表示（例：「8 □ 7 ＝ 15」）。表示だけで、判定は行わない。
 * 数字・□・「＝」はすべて同じ文字サイズ・太さにする。
 */
const props = defineProps<{
  question: CalcSignQuestion
  /** true なら「□」を正しい記号に置きかえる（判定後） */
  revealed: boolean
}>()

/** 読み上げ用（判定前は「8 と 7 で 15」、判定後は「8 たす 7 は 15」） */
const label = computed(() => {
  const { left, operator, right, result } = props.question
  return props.revealed
    ? `${left} ${OPERATOR_READINGS[operator]} ${right} は ${result}`
    : `${left} と ${right} で ${result}`
})
</script>

<template>
  <p class="calc-sign-equation" role="img" :aria-label="label">
    <span>{{ question.left }}</span>
    <span class="sign-box" :class="{ 'is-revealed': revealed }">
      {{ revealed ? OPERATOR_SYMBOLS[question.operator] : '' }}
    </span>
    <span>{{ question.right }}</span>
    <span>＝</span>
    <span>{{ question.result }}</span>
  </p>
</template>

<style scoped>
.calc-sign-equation {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  font-size: var(--font-size-equation);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
}

/*
 * 記号の枠（□）。判定前は点線で「ここに入る」とわかるようにし、判定後は同じ大きさの実線の枠に記号を入れる
 * （式がずれないように）。見た目は add-sub の答えの枠にそろえる
 */
.sign-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* 記号 1 文字が入る幅・高さ（中が空でも数字と同じ高さにする） */
  width: 1.2em;
  height: 1.2em;
  border: var(--button-border-width) dashed var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-slot-bg);
}

.sign-box.is-revealed {
  border-style: solid;
  background: var(--color-surface);
}

/* せまい画面：間を狭くし、式が幅 360px に入るようにする */
@media (max-width: 599px) {
  .calc-sign-equation {
    gap: var(--space-xs);
  }
}
</style>
