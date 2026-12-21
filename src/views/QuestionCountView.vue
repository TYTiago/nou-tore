<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import { getQuestionCounts, resolveGame, resolveLevel } from '@/games/playSettings'

const route = useRoute()
const router = useRouter()
const game = computed(() => resolveGame(route.params.gameId))
const level = computed(() => (game.value ? resolveLevel(game.value, route.query.level) : undefined))
const counts = computed(() => (game.value ? getQuestionCounts(game.value) : []))

const backTo = computed<RouteLocationRaw>(() =>
  game.value && game.value.levels.length > 0
    ? { name: 'level', params: { gameId: game.value.id } }
    : { name: 'top' },
)

function selectCount(count: number): void {
  if (!game.value || level.value === undefined) return
  void router.push({
    name: 'play',
    params: { gameId: game.value.id },
    query: { ...(level.value ? { level: level.value.id } : {}), count: String(count) },
  })
}
</script>

<template>
  <PageLayout
    v-if="game && level !== undefined"
    :title="`${game.title}：問題の数をえらぶ`"
    :back-to="backTo"
  >
    <p v-if="level" class="selected-level">レベル：{{ level.label }}</p>
    <ul class="count-list">
      <li v-for="count in counts" :key="count">
        <BigButton block class="count-button" @press="selectCount(count)">{{ count }}問</BigButton>
      </li>
    </ul>
  </PageLayout>
</template>

<style scoped>
.selected-level {
  font-size: var(--font-size-body);
  color: var(--color-text-sub);
}

.count-list {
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

.count-list > li {
  flex: 1 1 var(--button-min-width);
  max-width: 300px;
}

/* せまい画面：縦 1 列に並べる */
@media (max-width: 599px) {
  .count-list {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    align-self: center;
    width: 100%;
    max-width: var(--stacked-button-max-width);
  }

  .count-list > li {
    flex: none;
    max-width: none;
  }
}

.count-button {
  min-height: calc(var(--button-min-height) * 2);
  font-size: var(--font-size-question);
}
</style>
