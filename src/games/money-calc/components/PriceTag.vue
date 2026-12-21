<script setup lang="ts">
import { formatYen } from '../logic'
import type { ShopItem } from '../types'

/** 品物の値札（名前と値段）。押せるものではないので影は付けない */
defineProps<{ item: ShopItem }>()
</script>

<template>
  <div class="price-tag">
    <span class="name">{{ item.name }}</span>
    <span class="price">{{ formatYen(item.price) }}</span>
  </div>
</template>

<style scoped>
.price-tag {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-xs) var(--space-xs);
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
</style>
