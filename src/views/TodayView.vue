<script setup lang="ts">
import { computed, ref } from 'vue'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useTodayResultsStore } from '@/stores/todayResults'

const store = useTodayResultsStore()
const resetDialogOpen = ref(false)
const justReset = ref(false)

const guide = computed(() => {
  if (store.records.length > 0) return '交代するときは「次の方に交代」を押してください'
  return justReset.value
    ? '記録を消しました。「トップへ」を押して始めてください'
    : '「トップへ」を押して脳トレを選んでください'
})

function confirmReset(): void {
  store.reset()
  resetDialogOpen.value = false
  justReset.value = true
}
</script>

<template>
  <PageLayout title="今日の成果" :guide="guide" :back-to="{ name: 'top' }" back-label="トップへ">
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
          </span>
          <span class="record-score">{{ record.answered }}問中 {{ record.correct }}問 正解</span>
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
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
}

.total strong {
  color: var(--color-primary);
}

.record-list {
  flex: 1;
  min-height: 0;
  margin: var(--space-s) 0 0;
  padding: 0;
  overflow-y: auto;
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
  font-weight: var(--font-weight-bold);
}

.record-level {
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
</style>
