<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import { resolveGame } from '@/games/playSettings'
import type { GameLevel } from '@/types/game'

const route = useRoute()
const router = useRouter()
const game = computed(() => resolveGame(route.params.gameId))

function selectLevel(level: GameLevel): void {
  if (!game.value) return
  void router.push({ name: 'count', params: { gameId: game.value.id }, query: { level: level.id } })
}
</script>

<template>
  <PageLayout v-if="game" :title="`${game.title}：レベルをえらぶ`" :back-to="{ name: 'top' }">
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
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.level-list > li {
  flex: 1;
  max-width: 360px;
}

.level-button {
  min-height: calc(var(--button-min-height) * 2);
}

.level-label {
  font-size: var(--font-size-heading);
}

.level-description {
  font-size: var(--font-size-small);
  font-weight: normal;
  /* 説明の改行（\n）で行を分ける（ことばの途中で折り返さないように） */
  white-space: pre-line;
}
</style>
