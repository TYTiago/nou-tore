<script setup lang="ts">
import type { DailyBestResult } from '@/utils/dailyBest'
import { formatTiming } from '@/utils/playTime'

/**
 * 結果画面の「今日のベスト」。自分の今日の記録だけを良い順に出す（ほかの方とはくらべない）。
 * 良い記録が出たときだけ言葉にし、下がったときは何も言わない。
 */
defineProps<{
  best: DailyBestResult
  /** 「正解」「クリア」など、ゲームごとの言葉 */
  scoreLabel: string
}>()
</script>

<template>
  <section class="daily-best">
    <h2 class="title">今日のベスト</h2>
    <p v-if="best.isNewBest" class="new-best">今日いちばんです！</p>
    <ol class="list">
      <li
        v-for="({ record, isCurrent }, index) in best.entries"
        :key="index"
        class="entry"
        :class="{ 'is-current': isCurrent }"
      >
        <span class="rank">{{ index + 1 }}番</span>
        <!-- 「時間を測る」は時間も出すので、1 行に入るよう「正解」を省く -->
        <span class="result">
          {{ record.correct }}問
          {{ record.timing.id === 'measure' ? formatTiming(record.timing) : scoreLabel }}
        </span>
        <!-- 印の場所はいつも空けておき、点数の位置をそろえる -->
        <span class="current"><span v-if="isCurrent" class="current-mark">今回</span></span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.daily-best {
  padding: var(--space-s);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
  background: var(--color-surface);
  text-align: center;
}

.title {
  font-size: var(--font-size-body);
  line-height: 1.3;
}

.new-best {
  color: var(--color-correct);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
}

.list {
  display: grid;
  /* 番号・点数・印の列を、どの行でもそろえる */
  grid-template-columns: auto auto auto;
  justify-content: center;
  margin: var(--space-xs) 0 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-small);
}

.entry {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  column-gap: var(--space-s);
  padding: var(--space-xs);
  border-radius: var(--button-radius);
  text-align: start;
}

.entry.is-current {
  background: var(--color-card-selected-bg);
  font-weight: var(--font-weight-bold);
}

.rank {
  white-space: nowrap;
}

.result {
  /* 折り返すときは空白の所だけで */
  word-break: keep-all;
}

/* 「今回」がない行も、同じ高さにそろえる */
.current {
  min-height: 1lh;
}

.current-mark {
  display: inline-block;
  padding: 0 var(--space-xs);
  border-radius: var(--space-xs);
  background: var(--color-primary);
  color: var(--color-on-primary);
  white-space: nowrap;
}
</style>
