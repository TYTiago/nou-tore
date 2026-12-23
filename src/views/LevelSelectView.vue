<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import { nextLocation, previousLocation } from '@/games/playFlow'
import { resolveGame } from '@/games/playSettings'
import type { GameLevel } from '@/types/game'

const route = useRoute()
const router = useRouter()
const game = computed(() => resolveGame(route.params.gameId))
const backTo = computed<RouteLocationRaw>(() =>
  game.value ? previousLocation(game.value, 'level', route.query) : { name: 'top' },
)

function selectLevel(level: GameLevel): void {
  if (!game.value) return
  void router.push(nextLocation(game.value, { mode: route.query.mode, level: level.id }))
}
</script>

<template>
  <PageLayout v-if="game" :title="`${game.title}：レベルをえらぶ`" :back-to="backTo">
    <ul class="level-list">
      <li v-for="level in game.levels" :key="level.id">
        <BigButton block class="level-button" @press="selectLevel(level)">
          <span class="level-label">{{ level.label }}</span>
          <span v-if="level.description" class="level-description">{{ level.description }}</span>
        </BigButton>
      </li>
    </ul>
  </PageLayout>
</template>

<style scoped>
.level-list {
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

.level-list > li {
  /* 「むずかしい」（見出しの文字 5 文字）が 1 行に入る幅。入らない並びでは 2 段に折り返す */
  flex: 1 1
    calc(
      var(--font-size-heading) * 5 + var(--button-padding-x) * 2 + var(--button-border-width) * 2
    );
  max-width: 360px;
}

/* せまい画面：縦 1 列に並べる */
@media (max-width: 599px) {
  .level-list {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    align-self: center;
    width: 100%;
    max-width: var(--stacked-button-max-width);
  }

  .level-list > li {
    flex: none;
    max-width: none;
  }
}

.level-button {
  min-height: calc(var(--button-min-height) * 2);
}

.level-label {
  word-break: auto-phrase;
  font-size: var(--font-size-heading);
}

.level-description {
  word-break: auto-phrase;
  font-size: var(--font-size-small);
  font-weight: normal;
  /* 説明の改行（\n）で行を分ける（ことばの途中で折り返さないように） */
  white-space: pre-line;
}
</style>
