<script setup lang="ts">
import { computed } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import BigButton from '@/components/BigButton.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import { useNextLabel } from '@/composables/useQuestionProgress'

/**
 * ゲームの問題画面を読み込めなかったとき（通信が切れたときなど）に、代わりに出す画面。
 * 答えずに次の問題へ進める。「やめる」は問題の枠に付いている。
 */
defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()
const nextLabel = useNextLabel(computed(() => true))
</script>

<template>
  <QuestionFrame :current="1" :total="questionCount" instruction="つぎへ 進んでください" spaced>
    <p class="message">この 問題は いま 出せません</p>
    <template #answer>
      <BigButton class="next" @press="emit('finish')">{{ nextLabel }}</BigButton>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.message {
  /* 折り返すときは空白の所だけで */
  word-break: keep-all;
  font-size: var(--font-size-heading);
  text-align: center;
}
</style>
