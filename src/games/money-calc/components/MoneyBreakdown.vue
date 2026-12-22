<script setup lang="ts">
import { computed } from 'vue'
import { breakDownYen, formatPieces, isBill } from '../logic'
import MoneyPieceIcon from './MoneyPieceIcon.vue'

/**
 * 金額を、いちばん少ない枚数のお札・硬貨の絵で見せる。同じ額面は 1 枚だけ描き、下に「×3」と枚数を書く。
 * 横に columns 枚ずつ並べる大きさにし（入らなければ折り返す）、硬貨の大きさは置き場所の幅で決める
 */
const props = defineProps<{
  amount: number
  /** 横に並べる枚数（1 問の中でそろえる。coinColumnsOf） */
  columns: number
}>()

const pieces = computed(() => breakDownYen(props.amount))
</script>

<template>
  <div class="money-breakdown" role="img" :aria-label="formatPieces(pieces)">
    <div class="pieces" :style="{ '--columns': columns }">
      <div
        v-for="piece in pieces"
        :key="piece.value"
        class="piece"
        :class="{ 'piece--bill': isBill(piece.value) }"
      >
        <MoneyPieceIcon class="icon" :value="piece.value" />
        <span class="count">×{{ piece.count }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 置き場所の幅に合わせるため、幅を内容で決めない（親の幅いっぱい） */
.money-breakdown {
  container-type: inline-size;
  width: 100%;
}

.pieces {
  /* 横に --columns 枚並ぶ大きさ。小さくなりすぎるときは折り返す */
  --coin-size: clamp(
    var(--money-coin-min-size),
    (100cqi - var(--money-coin-gap) * (var(--columns) - 1)) / var(--columns),
    var(--money-coin-max-size)
  );

  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-xs) var(--money-coin-gap);
}

/* 枚数の文字が硬貨より広いとき（小さい画面）は、文字の幅に広げる */
.piece {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: var(--coin-size);
}

.icon {
  width: var(--coin-size);
  height: auto;
}

/* お札は硬貨 2 枚分の幅（縦横比 2：1） */
.piece--bill .icon {
  width: calc(var(--coin-size) * 2);
}

.count {
  font-size: var(--font-size-small);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
  white-space: nowrap;
}
</style>
