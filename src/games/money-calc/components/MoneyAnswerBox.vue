<script setup lang="ts">
/** こたえ欄（「こたえ ［ 270 ］ 円」）。入れた数字を右寄せで出す。空のときは枠だけ */
defineProps<{ value: string }>()
</script>

<template>
  <div class="money-answer-box">
    <span class="label">こたえ</span>
    <span class="box" aria-live="polite">{{ value }}</span>
    <span class="unit">円</span>
  </div>
</template>

<style scoped>
.money-answer-box {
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
  min-width: var(--money-answer-box-width);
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
