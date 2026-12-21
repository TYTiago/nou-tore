<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { generateQuestions, isCorrect, toSampleLevel } from './logic'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toSampleLevel(props.level), props.questionCount)
const index = ref(0)
const selected = ref<number | null>(null)

const current = computed(() => questions[index.value])
const isLast = computed(() => index.value >= questions.length - 1)
const answeredCorrectly = computed(
  () =>
    current.value !== undefined &&
    selected.value !== null &&
    isCorrect(current.value, selected.value),
)
const nextLabel = computed(() => (isLast.value ? '結果を見る' : '次へ'))

function choose(choice: number): void {
  if (!current.value || selected.value !== null) return
  selected.value = choice
  emit('answer', isCorrect(current.value, choice))
}

function next(): void {
  if (isLast.value) {
    emit('finish')
    return
  }
  index.value++
  selected.value = null
}
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    instruction="上と同じ数字を下からえらんでください"
  >
    <p class="target">{{ current.target }}</p>

    <!-- 正誤の記号。正解の数字は上に出ているので記号だけにする -->
    <template #feedback>
      <AnswerFeedback v-if="selected !== null" :correct="answeredCorrectly" />
    </template>

    <template #answer>
      <div v-if="selected === null" class="choices">
        <BigButton
          v-for="choice in current.choices"
          :key="choice"
          variant="secondary"
          class="choice"
          @press="choose(choice)"
        >
          {{ choice }}
        </BigButton>
      </div>
      <div v-else class="after-answer">
        <BigButton @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.target {
  font-size: var(--font-size-question);
  font-weight: var(--font-weight-bold);
}

.choices,
.after-answer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}

.choice {
  font-size: var(--font-size-heading);
}
</style>
