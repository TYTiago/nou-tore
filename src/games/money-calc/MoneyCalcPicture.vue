<script setup lang="ts">
import MoneyPieceIcon from './components/MoneyPieceIcon.vue'
import type { YenDenomination } from './types'

/** トップ画面の絵：値札「120円」と、100 円玉 1 つ・10 円玉 2 つ（docs/design/game-picture.md） */
const PRICE_LABEL = '120円'
const COIN_ROWS: readonly (readonly YenDenomination[])[] = [[100], [10, 10]]
</script>

<template>
  <span class="money-calc-picture">
    <span class="price-tag">{{ PRICE_LABEL }}</span>
    <span class="coins">
      <span v-for="(row, r) in COIN_ROWS" :key="r" class="coin-row">
        <MoneyPieceIcon v-for="(value, i) in row" :key="i" class="coin" :value="value" />
      </span>
    </span>
  </span>
</template>

<style scoped>
.money-calc-picture {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6cqw;
  width: 100%;
  height: 100%;
}

/* 文字・硬貨の大きさは絵の枠（.game-picture）に対する割合 */
.price-tag {
  padding: 2cqh 4cqw;
  border: var(--button-border-width) solid var(--color-price-tag-border);
  border-radius: var(--game-picture-radius);
  background: var(--color-price-tag-bg);
  color: var(--color-text);
  font-size: 24cqh;
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
}

.coins {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3cqh;
}

.coin-row {
  display: flex;
  gap: 3cqh;
}

.coin {
  width: 38cqh;
  height: 38cqh;
}
</style>
