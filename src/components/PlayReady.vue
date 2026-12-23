<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import BigButton from './BigButton.vue'
import PageLayout from './PageLayout.vue'
import { previousLocation } from '@/games/playFlow'
import type { PlaySettings } from '@/games/playSettings'
import { formatSeconds } from '@/utils/playTime'

/** タイムアタックを始める前の画面。「はじめる」を押すまで、時計は進まない */
const props = defineProps<{ settings: PlaySettings }>()
const emit = defineEmits<{ start: [] }>()

const route = useRoute()
const backTo = computed<RouteLocationRaw>(() =>
  previousLocation(props.settings.game, 'play', route.query),
)

const title = computed(() => {
  const { game, level } = props.settings
  return level ? `${game.title}（${level.label}）` : game.title
})

/** これからすること。空白の所だけで折り返す */
function summarize({ mode, questionCount }: PlaySettings): string {
  switch (mode.id) {
    case 'normal':
      return `${questionCount}問 とく`
    case 'sprint':
      return `${formatSeconds(mode.limitSeconds)}で 何問 とけるか`
    case 'limit':
      return `${questionCount}問を ${formatSeconds(mode.limitSeconds)}で とく`
    case 'measure':
      return `${questionCount}問 とく時間を 測る`
  }
}
</script>

<template>
  <PageLayout :title="title" :back-to="backTo">
    <div class="ready">
      <p class="summary">{{ summarize(settings) }}</p>
      <BigButton class="start" @press="emit('start')">はじめる</BigButton>
    </div>
  </PageLayout>
</template>

<style scoped>
.ready {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-xl);
  text-align: center;
}

.summary {
  word-break: keep-all;
  font-size: var(--font-size-question);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
}

.ready > .start {
  min-height: calc(var(--button-min-height) * 1.5);
  padding-inline: var(--space-xl);
  font-size: var(--font-size-question);
}
</style>
