<script setup lang="ts">
import { computed } from 'vue'

/** しりとりでつながった 3 つのことば（例：たぬき → き□ね → ねこ）。まん中のことばの 2 文字目を □ にする */
const props = defineProps<{
  previous: string
  /** まん中のことば（3 文字） */
  word: string
  next: string
  /** □ に正解の文字を入れて見せる */
  revealed: boolean
}>()

const letters = computed(() => {
  const [head = '', blank = '', tail = ''] = [...props.word]
  return { head, blank, tail }
})
const spokenWord = computed(() =>
  props.revealed ? props.word : `${letters.value.head}、しかく、${letters.value.tail}`,
)
</script>

<template>
  <div class="word-chain">
    <p class="word">{{ previous }}</p>
    <p class="word">
      <span class="arrow" aria-hidden="true">→</span>
      <span class="target" aria-hidden="true">
        <span>{{ letters.head }}</span>
        <span class="blank" :class="{ 'blank--filled': revealed }">{{
          revealed ? letters.blank : ''
        }}</span>
        <span>{{ letters.tail }}</span>
      </span>
      <span class="sr-only">{{ spokenWord }}</span>
    </p>
    <p class="word"><span class="arrow" aria-hidden="true">→</span>{{ next }}</p>
  </div>
</template>

<style scoped>
.word-chain {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 var(--space-s);
}

.word {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-chain-word);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  white-space: nowrap;
}

.arrow {
  color: var(--color-text-sub);
  font-size: var(--font-size-heading);
}

.target {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-chain-target);
  line-height: 1;
}

/* 文字が入っても大きさが変わらないよう、縦横を決めておく */
.blank {
  display: grid;
  place-items: center;
  width: 1.2em;
  height: 1.2em;
  border: calc(var(--button-border-width) * 2) solid var(--color-primary);
  border-radius: var(--button-radius);
  background: var(--color-slot-bg);
}

.blank--filled {
  border-color: var(--color-correct);
  background: var(--color-correct-bg);
}

/* 縦向き：1 列に並べる。矢印はことばの左に置く */
@media (orientation: portrait) {
  .word-chain {
    flex-direction: column;
    flex-wrap: nowrap;
    gap: var(--space-xs);
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
