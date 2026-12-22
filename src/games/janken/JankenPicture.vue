<script setup lang="ts">
import JankenHandIcon from './components/JankenHandIcon.vue'
import type { Hand } from './types'

/** トップ画面の絵：グー・チョキ・パー（docs/design/game-picture.md） */
const HANDS: readonly Hand[] = ['rock', 'scissors', 'paper']
</script>

<template>
  <span class="janken-picture">
    <JankenHandIcon v-for="hand in HANDS" :key="hand" class="hand" :hand="hand" />
  </span>
</template>

<style scoped>
.janken-picture {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4cqw;
  width: 100%;
  height: 100%;
}

/* 大きさは絵の枠（.game-picture）に対する割合 */
.hand {
  flex: none;
  width: min(28cqw, 80cqh);
  height: min(28cqw, 80cqh);
}
</style>
