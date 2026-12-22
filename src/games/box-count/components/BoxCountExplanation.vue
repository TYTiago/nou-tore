<script setup lang="ts">
import { formatCount, formatLayerLine } from '../logic'

/** 2 回とも不正解のときの説明（正解の数・段ごとの数・点線の箱の意味） */
defineProps<{
  answer: number
  /** 段ごとの箱の数（下の段から） */
  layerCounts: readonly number[]
  /** かくれていた箱がある（点線の説明を出す） */
  hasHidden: boolean
}>()
</script>

<template>
  <div class="box-count-explanation" role="status">
    <p class="total">
      ぜんぶで <strong class="total-count">{{ formatCount(answer) }}</strong>
    </p>
    <ul class="layers">
      <li v-for="(count, i) in layerCounts" :key="i">{{ formatLayerLine(i + 1, count) }}</li>
    </ul>
    <p v-if="hasHidden" class="hidden-note">
      <svg class="sample" viewBox="0 0 44 44" aria-hidden="true">
        <rect x="4" y="4" width="36" height="36" />
      </svg>
      <span>てんせんの はこが かくれて いた はこ です</span>
    </p>
  </div>
</template>

<style scoped>
.box-count-explanation {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-s);
  width: var(--keypad-width);
  max-width: 100%;
  color: var(--color-text);
  font-size: var(--font-size-body);
  line-height: 1.4;
}

.total {
  font-weight: var(--font-weight-bold);
}

.total-count {
  font-size: var(--font-size-money);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.layers {
  margin: 0;
  padding: 0;
  list-style: none;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.hidden-note {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  /* 分かち書きの空白の所だけで折り返す */
  word-break: keep-all;
}

.sample {
  flex-shrink: 0;
  width: var(--box-hidden-sample-size);
  height: var(--box-hidden-sample-size);
}

/* 絵の点線（BoxStackFigure）と同じ見た目 */
.sample rect {
  fill: none;
  stroke: var(--color-box-hidden-edge);
  stroke-width: var(--box-hidden-edge-width);
  stroke-dasharray: var(--box-hidden-dash);
}
</style>
