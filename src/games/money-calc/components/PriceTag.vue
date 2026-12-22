<script setup lang="ts">
import { formatYen } from '../logic'
import type { ShopItem } from '../types'
import MoneyBreakdown from './MoneyBreakdown.vue'

/** 品物の値札（名前・値段と、値段ぶんの硬貨の絵）。押せるものではないので影は付けない */
defineProps<{
  item: ShopItem
  /** 硬貨の絵を横に並べる枚数（MoneyBreakdown） */
  coinColumns: number
}>()
</script>

<template>
  <div class="price-tag">
    <span class="name">{{ item.name }}</span>
    <span class="price">{{ formatYen(item.price) }}</span>
    <MoneyBreakdown class="coins" :amount="item.price" :columns="coinColumns" />
  </div>
</template>

<style scoped>
.price-tag {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-xs);
  border: var(--button-border-width) solid var(--color-price-tag-border);
  border-radius: var(--button-radius);
  background: var(--color-price-tag-bg);
  color: var(--color-text);
}

.name {
  font-size: var(--font-size-body);
  line-height: 1.4;
  white-space: nowrap;
}

.price {
  font-size: var(--font-size-money);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
}

.coins {
  margin-top: var(--space-xs);
}

/* ヘッダーで低くなったタブレットの横向き：硬貨が 3 枚ずつ並ぶ幅を取る */
@media (orientation: landscape) and (min-width: 950px) and (max-height: 719px) {
  .price-tag {
    padding-inline: 0;
  }
}
</style>
