<script setup lang="ts">
/** テンキーのこたえ欄（「こたえ ［ 270 ］ 円」）。入れた数字を右寄せで出す。空のときは枠だけ */
defineProps<{
  /** 入れた数字（空文字は未入力） */
  value: string
  /** 数字の右に出す単位（例：「円」） */
  unit: string
  /** 入れられるけた数（枠の幅を決める） */
  maxDigits: number
}>()
</script>

<template>
  <div class="number-answer-box" :style="{ '--answer-box-digits': maxDigits }">
    <span class="label">こたえ</span>
    <span class="box" aria-live="polite">{{ value }}</span>
    <span class="unit">{{ unit }}</span>
  </div>
</template>

<style scoped>
.number-answer-box {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  color: var(--color-text);
}

.label {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  white-space: nowrap;
}

.box {
  box-sizing: content-box;
  /* けた数分の幅（ch は数字 1 けたの幅）と、少しのゆとり */
  min-width: calc(var(--answer-box-digits) * 1ch + 0.6ch);
  /* 空のときも数字 1 行分の高さを取る */
  min-height: 1.2em;
  padding: var(--space-xs) var(--space-s);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-answer-box-bg);
  font-size: var(--font-size-money);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  text-align: right;
}

.unit {
  font-size: var(--font-size-money);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
}
</style>
