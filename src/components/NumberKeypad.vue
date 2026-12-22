<script setup lang="ts">
import { computed } from 'vue'
import BigButton from './BigButton.vue'
import { appendDigit, deleteLastDigit, KEYPAD_DIGIT_ROWS } from '@/utils/numberInput'

/**
 * テンキー（電卓と同じ並び：7 8 9／4 5 6／1 2 3／0・1つ けす・ぜんぶ けす）。
 * 入れた数字は v-model（文字列）で受け渡す。先頭の 0・けた数の上限の扱いは utils/numberInput.ts に従う。
 */
const props = withDefaults(
  defineProps<{
    /** 入れた数字（空文字は未入力） */
    modelValue: string
    /** 入れられるけた数 */
    maxDigits: number
    /** すべてのボタンを押せなくする（答えが決まったあとなど） */
    disabled?: boolean
  }>(),
  { disabled: false },
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const digits = KEYPAD_DIGIT_ROWS.flat()
/** 消すものがないときは、消すボタンを押せなくする */
const cannotDelete = computed(() => props.disabled || props.modelValue === '')

function pressDigit(digit: number): void {
  if (props.disabled) return
  emit('update:modelValue', appendDigit(props.modelValue, digit, props.maxDigits))
}

function pressDeleteLast(): void {
  if (cannotDelete.value) return
  emit('update:modelValue', deleteLastDigit(props.modelValue))
}

function pressClear(): void {
  if (cannotDelete.value) return
  emit('update:modelValue', '')
}
</script>

<template>
  <div class="number-keypad" role="group" aria-label="すうじの ボタン">
    <BigButton
      v-for="digit in digits"
      :key="digit"
      variant="secondary"
      class="key key--digit"
      :disabled="disabled"
      @press="pressDigit(digit)"
    >
      {{ digit }}
    </BigButton>
    <BigButton
      variant="secondary"
      class="key key--digit key--zero"
      :disabled="disabled"
      @press="pressDigit(0)"
    >
      0
    </BigButton>
    <BigButton
      class="key key--action key--delete"
      :disabled="cannotDelete"
      @press="pressDeleteLast"
    >
      1つ けす
    </BigButton>
    <BigButton class="key key--action key--clear" :disabled="cannotDelete" @press="pressClear">
      ぜんぶ けす
    </BigButton>
  </div>
</template>

<style scoped>
/* 6 列の格子。数字・けすボタンは 2 列ずつ使う（せまい画面で 0 の段を分けるため） */
.number-keypad {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--keypad-gap);
  width: var(--keypad-width);
  max-width: 100%;
}

/* BigButton の最小の幅・左右の余白を上書きする（詳細度を上げて、CSS の読み込み順によらず効かせる） */
.number-keypad > .key {
  grid-column: span 2;
  min-width: auto;
  padding-inline: var(--space-xs);
}

.number-keypad > .key--digit {
  font-size: var(--font-size-keypad);
  font-variant-numeric: tabular-nums;
}

/* 「1つ けす」「ぜんぶ けす」は空白の所だけで折り返し、2 行にする */
.number-keypad > .key--action {
  font-size: var(--font-size-small);
  line-height: 1.3;
  word-break: keep-all;
}

/*
 * せまい画面：3 列のマス（幅 360px で約 89px）に「ぜんぶ」が入らないため、
 * 4 段目を 0（6 列ぶん）、5 段目を「1つ けす」「ぜんぶ けす」（3 列ずつ）に分ける
 */
@media (max-width: 599px) {
  .number-keypad {
    width: 100%;
  }

  .number-keypad > .key--zero {
    grid-column: span 6;
  }

  .number-keypad > .key--action {
    grid-column: span 3;
  }
}

/* ヘッダーで低くなったタブレットの横向き：右はしに 0・「1つ けす」「ぜんぶ けす」を縦に並べ、3 段に収める */
@media (orientation: landscape) and (min-width: 950px) and (max-height: 719px) {
  .number-keypad {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }

  /* 問題の置き場所を広く取るため、余白を詰めて「ぜんぶ」が入るぎりぎりの幅にする */
  .number-keypad > .key {
    padding: 0;
  }

  /* 2 行の文字でも、ボタンの高さを数字とそろえる */
  .number-keypad > .key--action {
    line-height: 1.15;
  }

  .number-keypad > .key--zero,
  .number-keypad > .key--action {
    grid-column: 7 / span 2;
  }

  .number-keypad > .key--zero {
    grid-row: 1;
  }

  .number-keypad > .key--delete {
    grid-row: 2;
  }

  .number-keypad > .key--clear {
    grid-row: 3;
  }
}
</style>
