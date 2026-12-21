<script setup lang="ts">
/**
 * 文字カード 1 枚の見た目。操作は WordSortBoard が受け持つ。
 * 状態は色だけでなく、枠の太さ・持ち上がり・▼の印でも区別する。
 * 大きさと文字の大きさは WordSortBoard が決めた --card・--card-font を使う。
 */
defineProps<{
  text: string
  state: 'idle' | 'selected' | 'placed' | 'dragging'
}>()
</script>

<template>
  <div class="letter-card" :class="`letter-card--${state}`">
    <span v-if="state === 'selected'" class="selected-mark" aria-hidden="true">▼</span>
    <span class="text">{{ text }}</span>
  </div>
</template>

<style scoped>
.letter-card {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--card, var(--card-size));
  height: var(--card, var(--card-size));
  border: var(--button-border-width) solid var(--color-card-border);
  border-radius: var(--button-radius);
  background: var(--color-card-bg);
  color: var(--color-text);
  font-size: var(--card-font, var(--font-size-card));
  font-weight: var(--font-weight-bold);
  line-height: 1;
  box-shadow: var(--shadow-card);
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  transition:
    transform var(--duration-fast),
    box-shadow var(--duration-fast);
}

/* 当たり判定を見た目より広げる */
.letter-card::after {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--hit-area-extra));
}

/* 「ぎょ」「ちゃ」など 2 文字のカードも枠に収まるよう、字間を詰める（文字サイズは下げない） */
.text {
  font-feature-settings: 'palt';
  letter-spacing: -0.04em;
}

.letter-card--selected {
  border-color: var(--color-primary);
  border-width: calc(var(--button-border-width) * 2);
  background: var(--color-card-selected-bg);
  box-shadow: var(--shadow-card-lifted);
  transform: translateY(var(--card-lift));
}

.letter-card--placed {
  box-shadow: none;
}

.letter-card--dragging {
  border-color: var(--color-primary);
  transform: scale(1.08);
  box-shadow: var(--shadow-card-lifted);
  cursor: grabbing;
}

.selected-mark {
  position: absolute;
  top: -1.1em;
  left: 50%;
  transform: translateX(-50%);
  color: var(--color-primary);
  font-size: var(--font-size-small);
}
</style>
