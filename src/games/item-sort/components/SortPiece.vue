<script setup lang="ts">
import { ITEMS } from '../data'
import type { ItemId } from '../types'
import ItemIcon from './ItemIcon.vue'

/**
 * 品物 1 個の見た目（絵と名前）。操作は ItemSortBoard が受け持つ。
 * 選んだ状態は色だけでなく、枠の太さと持ち上がりでも区別する。大きさは置き場所いっぱいに広がる
 */
defineProps<{
  itemId: ItemId
  state: 'idle' | 'selected' | 'dragging'
}>()
</script>

<template>
  <div class="sort-piece" :class="`sort-piece--${state}`">
    <ItemIcon class="icon" :item-id="itemId" />
    <span class="name">{{ ITEMS[itemId].name }}</span>
    <span v-if="state === 'selected'" class="sr-only">を えらんでいます</span>
  </div>
</template>

<style scoped>
.sort-piece {
  --ring: 0 0 0 0 transparent;

  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border: var(--button-border-width) solid var(--color-card-border);
  border-radius: var(--button-radius);
  background: var(--color-card-bg);
  color: var(--color-text);
  box-shadow: var(--ring), var(--shadow-card);
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  transition:
    transform var(--duration-fast),
    box-shadow var(--duration-fast);
}

/* 当たり判定を見た目より広げる */
.sort-piece::after {
  content: '';
  position: absolute;
  inset: calc(-1 * (var(--hit-area-extra) + var(--button-border-width)));
}

/* 名前を除いた残りの場所いっぱいに描く（縦横の比は保たれる） */
.icon {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  width: 100%;
  padding-top: calc(var(--space-xs) / 2);
}

.name {
  flex-shrink: 0;
  font-size: var(--font-size-small);
  font-weight: var(--font-weight-bold);
  line-height: 1.15;
  white-space: nowrap;
}

/* 枠の太さを変えると中の絵が動くので、内側に線を重ねて太く見せる */
.sort-piece--selected {
  --ring: inset 0 0 0 var(--button-border-width) var(--color-primary);

  border-color: var(--color-primary);
  background: var(--color-card-selected-bg);
  box-shadow: var(--ring), var(--shadow-card-lifted);
  transform: translateY(var(--card-lift));
}

.sort-piece--dragging {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-card-lifted);
  transform: scale(1.05);
  cursor: grabbing;
}

/* 縦向き・低い画面：品物が横長になるので、絵の右に名前を書く */
@media (orientation: portrait) {
  .sort-piece {
    flex-direction: row;
    gap: var(--space-s);
    padding: 0 var(--space-m);
  }

  .icon {
    height: 100%;
    padding: calc(var(--space-xs) / 2) 0;
  }
}

/* せまい画面：横に並べると絵が入らないので、絵の下に名前を書く */
@media (max-width: 599px) {
  .sort-piece {
    flex-direction: column;
    gap: 0;
    padding: 0;
  }

  .icon {
    height: auto;
    padding: calc(var(--space-xs) / 2) 0 0;
  }
}

@media (max-height: 559px) {
  .sort-piece {
    flex-direction: row;
    gap: 0;
    padding: 0 calc(var(--space-xs) / 2) 0 0;
  }

  .icon {
    height: 100%;
    padding: calc(var(--space-xs) / 2) 0;
  }
}

/* ヘッダーで低くなったタブレットの横向き：基準の端末と同じく、絵の下に名前を書く */
@media (orientation: landscape) and (min-width: 950px) and (max-height: 719px) {
  .sort-piece {
    flex-direction: column;
    padding: 0;
  }

  .icon {
    height: auto;
    padding: calc(var(--space-xs) / 2) 0 0;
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
