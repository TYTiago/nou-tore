<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import { useTodayResultsStore } from '@/stores/todayResults'
import { getScoreLabel } from '@/games/playSettings'

const route = useRoute()
const router = useRouter()
const store = useTodayResultsStore()

/** 直前に記録したこのゲームの成績 */
const record = computed(() => {
  const latest = store.latestRecord
  return latest && latest.gameId === route.params.gameId ? latest : null
})

if (!record.value) void router.replace({ name: 'top' })

const scoreLabel = computed(() => (record.value ? getScoreLabel(record.value.gameId) : ''))

const subtitle = computed(() => {
  if (!record.value) return ''
  const level = record.value.levelLabel ? `（${record.value.levelLabel}）` : ''
  return `${record.value.gameTitle}${level}`
})

function retry(): void {
  if (!record.value) return
  void router.push({
    name: 'play',
    params: { gameId: record.value.gameId },
    query: {
      ...(record.value.levelId ? { level: record.value.levelId } : {}),
      count: String(record.value.questionCount),
    },
  })
}
</script>

<template>
  <PageLayout v-if="record" title="結果">
    <div class="result">
      <p class="subtitle">{{ subtitle }}</p>
      <p class="score">
        {{ record.answered }}問中 <strong>{{ record.correct }}問</strong> {{ scoreLabel }}
      </p>
      <p class="message">
        <template v-if="record.quit">ここまでの結果です。</template>おつかれさまでした！
      </p>
    </div>
    <div class="actions">
      <BigButton @press="retry">もう一度やる</BigButton>
      <BigButton variant="secondary" @press="router.push({ name: 'top' })">ほかの脳トレ</BigButton>
      <BigButton variant="secondary" @press="router.push({ name: 'today' })">今日の成果</BigButton>
    </div>
  </PageLayout>
</template>

<style scoped>
.result {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-m);
  text-align: center;
}

.subtitle {
  font-size: var(--font-size-body);
  color: var(--color-text-sub);
}

.score {
  /* 折り返すときは空白の所だけで（「10問中／8問／正解」） */
  word-break: keep-all;
  font-size: var(--font-size-result);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
}

.score strong {
  color: var(--color-primary);
}

.message {
  word-break: auto-phrase;
  font-size: var(--font-size-heading);
}

.actions {
  display: flex;
  justify-content: center;
  gap: var(--space-button-gap);
  padding-bottom: var(--space-xs);
}

/* 縦向き・幅 999px 以下：ボタン 3 つは横 1 列に入らないので、縦に並べる */
@media (orientation: portrait), (max-width: 999px) {
  .actions {
    flex-direction: column;
    align-self: center;
    width: 100%;
    max-width: var(--stacked-button-max-width);
  }
}
</style>
