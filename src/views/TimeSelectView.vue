<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import { nextLocation, previousLocation } from '@/games/playFlow'
import { getTimeOptions, resolveGame, resolveLevel, resolveModeId } from '@/games/playSettings'
import { formatSeconds } from '@/utils/playTime'

/** 「何問とけるか」「時間内にとく」の時間をえらぶ */
const route = useRoute()
const router = useRouter()
const game = computed(() => resolveGame(route.params.gameId))
const level = computed(() => (game.value ? resolveLevel(game.value, route.query.level) : undefined))
const modeId = computed(() =>
  game.value ? resolveModeId(game.value, route.query.mode) : undefined,
)
const times = computed(() => (modeId.value ? getTimeOptions(modeId.value) : []))

const backTo = computed<RouteLocationRaw>(() =>
  game.value ? previousLocation(game.value, 'time', route.query) : { name: 'top' },
)

function selectTime(seconds: number): void {
  if (!game.value) return
  void router.push(nextLocation(game.value, { ...route.query, time: seconds }))
}
</script>

<template>
  <PageLayout
    v-if="game && level !== undefined"
    :title="`${game.title}：時間をえらぶ`"
    :back-to="backTo"
  >
    <p v-if="level" class="selected-level">レベル：{{ level.label }}</p>
    <ul class="time-list">
      <li v-for="seconds in times" :key="seconds">
        <BigButton block class="time-button" @press="selectTime(seconds)">
          {{ formatSeconds(seconds) }}
        </BigButton>
      </li>
    </ul>
  </PageLayout>
</template>

<style scoped>
.selected-level {
  font-size: var(--font-size-body);
  color: var(--color-text-sub);
}

.time-list {
  display: flex;
  /* 横 1 列に入らないとき（スマホの横向きなど）は 2 段に折り返す */
  flex-wrap: wrap;
  flex: 1;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.time-list > li {
  flex: 1 1 var(--button-min-width);
  max-width: 300px;
}

/* せまい画面：縦 1 列に並べる */
@media (max-width: 599px) {
  .time-list {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    align-self: center;
    width: 100%;
    max-width: var(--stacked-button-max-width);
  }

  .time-list > li {
    flex: none;
    max-width: none;
  }
}

.time-button {
  min-height: calc(var(--button-min-height) * 2);
  font-size: var(--font-size-question);
}
</style>
