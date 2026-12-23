<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import DailyBest from '@/components/DailyBest.vue'
import { useTodayResultsStore } from '@/stores/todayResults'
import { nextLocation } from '@/games/playFlow'
import { getScoreLabel, resolveGame } from '@/games/playSettings'
import { getDailyBest } from '@/utils/dailyBest'
import { formatTiming } from '@/utils/playTime'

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
  const { timing } = record.value
  // 「時間を測る」のかかった時間は、点数の下に出す
  const time = timing.id === 'measure' ? '' : `　${formatTiming(timing)}`
  return `${record.value.gameTitle}${level}${time}`.trimEnd()
})

/** 「時間を測る」で最後までといたときの、かかった時間 */
const elapsedText = computed(() =>
  record.value?.timing.id === 'measure' ? formatTiming(record.value.timing) : '',
)

/** タイムアタックの、自分の今日のベスト */
const dailyBest = computed(() => (record.value ? getDailyBest(store.records, record.value) : null))

function retry(): void {
  if (!record.value) return
  const { gameId, levelId, questionCount, timing } = record.value
  const game = resolveGame(gameId)
  if (!game) return
  void router.push(
    nextLocation(game, {
      mode: timing.id,
      level: levelId,
      count: questionCount,
      time: 'limitSeconds' in timing ? timing.limitSeconds : undefined,
    }),
  )
}
</script>

<template>
  <PageLayout v-if="record" title="結果">
    <div class="summary" :class="{ 'summary--best': dailyBest }">
      <div class="result">
        <p class="subtitle">{{ subtitle }}</p>
        <p class="score">
          {{ record.answered }}問中 <strong>{{ record.correct }}問</strong> {{ scoreLabel }}
        </p>
        <p v-if="elapsedText" class="elapsed">かかった時間 {{ elapsedText }}</p>
        <p class="message">
          <template v-if="record.quit">ここまでの結果です。</template>おつかれさまでした！
        </p>
      </div>
      <DailyBest v-if="dailyBest" :best="dailyBest" :score-label="scoreLabel" />
    </div>
    <div class="actions">
      <BigButton @press="retry">もう一度やる</BigButton>
      <BigButton variant="secondary" @press="router.push({ name: 'top' })">ほかの脳トレ</BigButton>
      <BigButton variant="secondary" @press="router.push({ name: 'today' })">今日の成果</BigButton>
    </div>
  </PageLayout>
</template>

<style scoped>
.summary {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: var(--space-l);
}

.result {
  display: flex;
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

.elapsed {
  word-break: keep-all;
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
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

/* 「今日のベスト」を右に並べるときは、点数が 1 行に入る大きさにする */
.summary--best .score {
  font-size: var(--font-size-question);
}

/* 縦向き・幅 949px 以下：「今日のベスト」とボタン 3 つは横 1 列に入らないので、縦に並べる */
@media (orientation: portrait), (max-width: 949px) {
  .summary {
    flex-direction: column;
    padding-bottom: var(--space-m);
  }

  .actions {
    flex-direction: column;
    align-self: center;
    width: 100%;
    max-width: var(--stacked-button-max-width);
  }
}
</style>
