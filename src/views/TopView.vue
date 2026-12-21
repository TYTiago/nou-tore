<script setup lang="ts">
import { useRouter } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import { GAMES } from '@/games'
import type { GameDefinition } from '@/types/game'

const router = useRouter()

function selectGame(game: GameDefinition): void {
  void router.push({ name: 'level', params: { gameId: game.id } })
}
</script>

<template>
  <PageLayout title="のうトレ">
    <template #actions>
      <BigButton variant="secondary" class="today" @press="router.push({ name: 'today' })">
        今日の成果
      </BigButton>
    </template>

    <p v-if="GAMES.length === 0" class="empty">まだ脳トレがありません</p>
    <ul v-else class="game-list">
      <li v-for="game in GAMES" :key="game.id">
        <BigButton block class="game-button" @press="selectGame(game)">
          <span class="game-title">{{ game.title }}</span>
          <span class="game-description">{{ game.description }}</span>
        </BigButton>
      </li>
    </ul>
  </PageLayout>
</template>

<style scoped>
.today {
  flex-shrink: 0;
  min-width: auto;
}

.game-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: var(--space-button-gap);
  margin: 0;
  padding: var(--space-xs) 0;
  list-style: none;
}

.game-button {
  min-height: calc(var(--button-min-height) * 1.6);
}

.game-title {
  font-size: var(--font-size-heading);
}

.game-description {
  word-break: auto-phrase;
  font-size: var(--font-size-small);
  font-weight: normal;
}

.empty {
  font-size: var(--font-size-body);
}

@media (max-width: 599px) {
  .game-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
