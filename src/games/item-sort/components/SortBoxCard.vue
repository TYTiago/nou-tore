<script setup lang="ts">
import type { ItemId, SortBox } from '../types'
import ItemIcon from './ItemIcon.vue'

/**
 * 貼り紙の付いた箱 1 つの見た目。操作は ItemSortBoard が受け持つ。
 * 箱はどれも同じ色・同じ大きさにし、貼り紙だけで見分ける。
 * 貼り紙の文字と、入った品物の大きさは ItemSortBoard が決めた --label-size・--content-size を使う
 */
defineProps<{
  box: SortBox
  /** 箱に入った品物（入れた順） */
  contents: readonly ItemId[]
  /** ここで離すと入ることを示す */
  highlighted: boolean
  /** 品物を選んでいて、次に箱を押せることを示す（どの箱も同じ見た目にし、答えの手がかりにしない） */
  awaiting: boolean
}>()
</script>

<template>
  <div class="sort-box" :class="{ 'is-awaiting': awaiting, 'is-highlighted': highlighted }">
    <p class="label">
      <ItemIcon v-if="box.target.kind === 'item'" class="label-icon" :item-id="box.target.itemId" />
      <span>{{ box.label }}<span class="sr-only">の はこ</span></span>
    </p>
    <div class="contents">
      <ItemIcon
        v-for="(itemId, index) in contents"
        :key="index"
        class="content-icon"
        :item-id="itemId"
      />
    </div>
  </div>
</template>

<style scoped>
.sort-box {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  width: 100%;
  height: 100%;
  border: var(--button-border-width) solid var(--color-sort-box-border);
  border-radius: calc(var(--space-xs) / 2);
  background: var(--color-sort-box-bg);
  color: var(--color-text);
  user-select: none;
  -webkit-user-select: none;
}

/* 箱のふたの折り目 */
.sort-box::before {
  content: '';
  position: absolute;
  inset: var(--space-xs) 0 auto;
  border-top: 2px solid var(--color-sort-box-border);
}

/* 当たり判定を見た目より広げる */
.sort-box::after {
  content: '';
  position: absolute;
  inset: calc(-1 * (var(--hit-area-extra) + var(--button-border-width)));
}

.is-awaiting {
  outline: calc(var(--button-border-width) * 2) dashed var(--color-primary);
  outline-offset: calc(var(--button-border-width) * -1);
}

.is-highlighted {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 calc(var(--button-border-width) * 2) var(--color-primary);
}

/* 貼り紙 */
.label {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: calc(var(--space-xs) / 2);
  padding: 0 calc(var(--space-xs) / 2);
  border: 1px solid var(--color-sort-box-border);
  background: var(--color-sort-label-bg);
  font-size: var(--label-size);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
  white-space: nowrap;
}

.label-icon {
  width: 1.2em;
  height: 1.2em;
}

/* 入った品物。場所は最初から取っておく */
.contents {
  display: flex;
  justify-content: center;
  gap: calc(var(--space-xs) / 2);
  height: var(--content-size);
}

.content-icon {
  width: var(--content-size);
  height: var(--content-size);
}

/* せまい画面：種類の箱は 1 行にし、左に貼り紙・右に入った品物を並べる（物の箱は貼り紙に絵も入るので 2 行のまま） */
@media (max-width: 599px) {
  .sort-box:not(:has(.label-icon)) {
    flex-direction: row;
    justify-content: space-between;
    padding: 0 calc(var(--space-xs) / 2);
  }

  /* 高さが低く、折り目の線が貼り紙に重なるため出さない */
  .sort-box::before {
    display: none;
  }
}

@media (max-height: 559px) {
  .sort-box::before {
    display: none;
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
