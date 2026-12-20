<script setup lang="ts">
import BigButton from './BigButton.vue'
import { useGameSession } from '@/composables/useGameSession'

/**
 * 問題の枠。プリントのように上から下へ並べ、1 問を 1 画面に収める。
 * 上：問題番号と指示文（右端に「やめる」）→ 中央：問題（default スロット）→ 下：回答（answer スロット）
 */
defineProps<{
  /** 何問目か（1 から） */
  current: number
  total: number
  /** 指示文（例：「答えをえらんでください」） */
  instruction: string
  /** 指示文を分かち書き（ことばの間に空白）で書いたとき true。空白の所だけで改行する */
  spaced?: boolean
}>()

const session = useGameSession()
</script>

<template>
  <div class="question-frame">
    <header class="header">
      <p class="number">
        <span class="sr-only">全部で{{ total }}問のうち</span>{{ current }}問目
        <span class="total" aria-hidden="true">／ {{ total }}問</span>
      </p>
      <h1 class="instruction" :class="{ 'instruction--spaced': spaced }">{{ instruction }}</h1>
      <BigButton v-if="session" variant="secondary" class="quit" @press="session.requestQuit()">
        やめる
      </BigButton>
    </header>

    <main class="question">
      <slot />
    </main>

    <section class="answer">
      <slot name="answer" />
    </section>
  </div>
</template>

<style scoped>
.question-frame {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: var(--space-s);
  height: 100%;
  padding: var(--space-page-y) var(--space-page-x);
}

.header {
  display: flex;
  align-items: center;
  gap: var(--space-m);
}

.number {
  flex-shrink: 0;
  padding: var(--space-xs) var(--space-m);
  border-radius: var(--button-radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  white-space: nowrap;
}

.total {
  font-size: var(--font-size-small);
}

.instruction {
  flex: 1;
  /* ことばの途中で改行しない（例：「こ／とば」） */
  word-break: auto-phrase;
  font-size: var(--font-size-heading);
  line-height: 1.3;
}

/* 分かち書きの指示文は、空白の所だけで改行する（「と／どけてください」のように切れないように） */
.instruction--spaced {
  word-break: keep-all;
}

.quit {
  flex-shrink: 0;
  min-width: auto;
}

.question {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-m);
  min-height: 0;
  overflow: hidden;
  padding: var(--space-m);
  background: var(--color-surface);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
}

.answer {
  display: flex;
  align-items: center;
  justify-content: center;
  /* ボタンの押下時の沈み込みと当たり判定の分だけ余裕を持たせる */
  min-height: calc(var(--button-min-height) + var(--space-s));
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
