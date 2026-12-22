<script setup lang="ts">
import type { BalanceItem } from '../types'

/**
 * てんびんにのせる丸い物 1 つの見た目（絵文字と名前）。操作は BalanceScalePlay が受け持つ。
 * 状態は色だけでなく、枠の太さ・持ち上がり・影・輪でも区別する。
 */
defineProps<{
  item: BalanceItem
  state: 'idle' | 'selected' | 'placed' | 'dragging'
  /** 重いほうであることを輪で示す（答えたあと） */
  marked?: boolean
}>()
</script>

<template>
  <div class="balance-piece" :class="[`balance-piece--${state}`, { 'is-marked': marked }]">
    <span class="disc" aria-hidden="true">{{ item.emoji }}</span>
    <span class="name">{{ item.name }}</span>
  </div>
</template>

<style scoped>
.balance-piece {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* ドラッグ中にスクロール・拡大させない（まわりのすき間からはスクロールできる） */
  touch-action: none;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* 当たり判定を見た目より広げる */
.balance-piece::after {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--hit-area-extra));
}

.disc {
  display: grid;
  place-items: center;
  width: var(--balance-piece-size);
  height: var(--balance-piece-size);
  border: var(--button-border-width) solid var(--color-primary);
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: 0 4px 0 var(--color-primary-pressed);
  font-family: var(--font-family-emoji);
  font-size: calc(var(--balance-piece-size) * 0.55);
  line-height: 1;
  transition:
    transform var(--duration-fast),
    box-shadow var(--duration-fast);
}

.name {
  font-size: var(--font-size-balance-name);
  font-weight: var(--font-weight-bold);
  line-height: var(--balance-name-line-height);
  white-space: nowrap;
}

.balance-piece--selected .disc {
  border-width: calc(var(--button-border-width) * 2);
  background: var(--color-card-selected-bg);
  box-shadow: var(--shadow-card-lifted);
  transform: translateY(var(--card-lift));
}

.balance-piece--placed .disc {
  box-shadow: none;
}

.balance-piece--dragging .disc {
  box-shadow: var(--shadow-card-lifted);
}

/* 動かしている間は、下の案内の文字と重なっても名前が読めるように地を付ける */
.balance-piece--dragging .name {
  padding-inline: var(--space-xs);
  border-radius: var(--button-radius);
  background: var(--color-surface);
}

/* 重いほう。太い枠の内側に、すき間をあけてもう 1 本の輪を描く（外側に描くと名前に重なる） */
.is-marked .disc {
  border-color: var(--color-correct);
  border-width: calc(var(--button-border-width) * 2);
  box-shadow:
    inset 0 0 0 var(--button-border-width) var(--color-surface),
    inset 0 0 0 calc(var(--button-border-width) * 2) var(--color-correct);
}
</style>
