<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import PageLayout from '@/components/PageLayout.vue'
import BigButton from '@/components/BigButton.vue'
import ModePicker from '@/components/ModePicker.vue'
import { nextLocation } from '@/games/playFlow'
import { gamesForMode } from '@/games/playSettings'
import { usePlayModeStore } from '@/stores/playMode'
import type { GameDefinition } from '@/types/game'

const router = useRouter()
const playMode = usePlayModeStore()
/** 選んだモードで使えるゲームだけを出す */
const games = computed(() => gamesForMode(playMode.mode))

function selectGame(game: GameDefinition): void {
  void router.push(nextLocation(game, { mode: playMode.mode }))
}
</script>

<template>
  <PageLayout title="のうトレ">
    <template #actions>
      <ModePicker :model-value="playMode.mode" @update:model-value="playMode.setMode" />
      <BigButton variant="secondary" class="today" @press="router.push({ name: 'today' })">
        今日の成果
      </BigButton>
    </template>

    <p v-if="games.length === 0" class="empty">まだ脳トレがありません</p>
    <ul v-else class="game-list">
      <li v-for="game in games" :key="game.id">
        <BigButton block class="game-button" @press="selectGame(game)">
          <!-- 絵は飾り。ボタンの名前はタイトルだけを読み上げる -->
          <span class="game-picture" aria-hidden="true">
            <component :is="game.picture" />
          </span>
          <span class="game-title">{{ game.title }}</span>
        </BigButton>
      </li>
    </ul>
    <!-- じゃんけんの手（ChatGPT）と、まちがいさがしの絵（Gemini）。docs/licenses.md -->
    <p class="ai-note">一部の絵は AI で作成しています</p>
  </PageLayout>
</template>

<style scoped>
.today {
  flex-shrink: 0;
  min-width: auto;
}

.game-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-content: start;
  gap: var(--space-button-gap);
  margin: 0;
  padding: var(--space-xs) 0;
  list-style: none;
}

/*
 * 最小幅（200px）は列の幅で決まるので外す。同じ段のボタンは高さをそろえ、
 * タイトルの行の数がちがっても絵の位置がそろうよう上から詰める
 */
.game-button {
  justify-content: flex-start;
  height: 100%;
  min-width: auto;
  padding-inline: var(--game-picture-padding);
}

/* ボタンの青の上に白い絵札を乗せる（絵の色が見えるように）。中の絵は枠の大きさ（cqh）で文字や部品の大きさを決める */
.game-picture {
  display: block;
  width: 100%;
  aspect-ratio: var(--game-picture-ratio);
  container-type: size;
  padding: var(--space-xs);
  border-radius: var(--game-picture-radius);
  background: var(--color-surface);
  color: var(--color-text);
}

.game-title {
  word-break: auto-phrase;
  font-size: var(--font-size-heading);
}

.ai-note {
  margin: 0;
  padding: var(--space-m) 0 var(--space-xs);
  color: var(--color-text-sub);
  font-size: var(--font-size-small);
  text-align: center;
}

.empty {
  font-size: var(--font-size-body);
}

/*
 * せまい画面（スマホの縦向き）：1 列にし、左に絵・右にタイトルを並べる
 * （2 列ではボタンの幅が約 156px しかなく、「じゃんけん」などが 28px でも入らないため）
 */
@media (max-width: 599px) {
  .game-list {
    grid-template-columns: minmax(0, 1fr);
  }

  .game-button {
    flex-direction: row;
    align-items: center;
    gap: var(--space-s);
    padding-block: var(--space-xs);
  }

  .game-picture {
    flex: none;
    width: var(--game-picture-width-row);
  }

  .game-title {
    flex: 1;
    min-width: 0;
    font-size: var(--font-size-button);
    text-align: start;
  }
}
</style>
