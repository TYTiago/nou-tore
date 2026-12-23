<script setup lang="ts">
import { ref } from 'vue'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { usePlayModeStore } from '@/stores/playMode'
import { useTodayResultsStore } from '@/stores/todayResults'
import { getScoreLabel } from '@/games/playSettings'
import { formatTiming } from '@/utils/playTime'

const store = useTodayResultsStore()
const playMode = usePlayModeStore()
const resetDialogOpen = ref(false)
const justReset = ref(false)

function confirmReset(): void {
  store.reset()
  playMode.reset()
  resetDialogOpen.value = false
  justReset.value = true
}
</script>

<template>
  <PageLayout title="今日の成果" :back-to="{ name: 'top' }" back-label="トップへ">
    <template #actions>
      <BigButton
        v-if="store.records.length > 0"
        variant="secondary"
        class="reset"
        @press="resetDialogOpen = true"
      >
        次の方に交代
      </BigButton>
    </template>

    <p v-if="store.records.length === 0" class="empty">
      {{ justReset ? '記録を消しました。' : 'まだ記録はありません。' }}
    </p>

    <template v-else>
      <p class="total">
        合計 {{ store.totalAnswered }}問中 <strong>{{ store.totalCorrect }}問</strong> 正解
      </p>
      <ol class="record-list">
        <li v-for="(record, index) in store.records" :key="index" class="record">
          <span class="record-game">
            {{ record.gameTitle }}
            <span v-if="record.levelLabel" class="record-level">（{{ record.levelLabel }}）</span>
            <span class="record-time">{{ formatTiming(record.timing) }}</span>
          </span>
          <span class="record-score"
            >{{ record.answered }}問中 {{ record.correct }}問
            {{ getScoreLabel(record.gameId) }}</span
          >
          <span v-if="record.quit" class="record-quit">途中まで</span>
        </li>
      </ol>
    </template>

    <ConfirmDialog
      :open="resetDialogOpen"
      message="次の方に交代しますか？"
      detail="今日の成果はすべて消えます。"
      confirm-label="交代する"
      cancel-label="もどる"
      @confirm="confirmReset"
      @cancel="resetDialogOpen = false"
    />
  </PageLayout>
</template>

<style scoped>
.reset {
  flex-shrink: 0;
  min-width: auto;
}

.empty {
  margin: auto;
  font-size: var(--font-size-heading);
}

.total {
  /* 折り返すときは空白の所だけで */
  word-break: keep-all;
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
}

.total strong {
  color: var(--color-primary);
}

.record-list {
  margin: var(--space-s) 0 0;
  padding: 0;
  list-style: none;
  border-top: var(--button-border-width) solid var(--color-border);
}

.record {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 7em;
  align-items: center;
  gap: var(--space-m);
  padding: var(--space-s) var(--space-xs);
  border-bottom: 2px solid var(--color-border);
  font-size: var(--font-size-body);
}

.record-game {
  /* ことばの途中で折り返さない */
  word-break: auto-phrase;
  font-weight: var(--font-weight-bold);
}

.record-level,
.record-time {
  font-weight: normal;
}

.record-score {
  white-space: nowrap;
}

.record-quit {
  padding: 0 var(--space-s);
  border: 2px solid var(--color-text-sub);
  border-radius: var(--button-radius);
  color: var(--color-text-sub);
  text-align: center;
  white-space: nowrap;
}

/* 縦向き・幅 949px 以下：1 件を 2 行にする（ゲーム名／成績と「途中まで」） */
@media (orientation: portrait), (max-width: 949px) {
  .record {
    grid-template-columns: auto auto;
    grid-template-areas:
      'game game'
      'score quit';
    justify-content: start;
    row-gap: var(--space-xs);
  }

  .record-game {
    grid-area: game;
  }

  .record-score {
    grid-area: score;
  }

  .record-quit {
    grid-area: quit;
  }
}

/* せまい画面：成績と「途中まで」も分けて 3 行にする（横に並べると成績の文が「途中まで」に隠れるため） */
@media (max-width: 599px) {
  .record {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'game'
      'score'
      'quit';
  }

  .record-quit {
    justify-self: start;
  }
}
</style>
