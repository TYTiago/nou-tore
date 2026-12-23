<script setup lang="ts">
import { onMounted, useId, useTemplateRef, watch } from 'vue'
import BigButton from './BigButton.vue'

/**
 * 時間が来たときの表示。下の問題を押せなくし、ボタンを押すまで次の画面へ進まない。
 * 1 問もとき終わっていないときは「0問」と出さず、もう一度やるか、ほかの脳トレをえらぶ。
 */
const props = defineProps<{
  open: boolean
  /** とき終わった問題がある（結果画面に進める） */
  hasResult: boolean
}>()
const emit = defineEmits<{ result: []; retry: []; top: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const messageId = useId()

/** 開く。Esc・端末の戻る操作で閉じられたときも、ボタンで進めるように開き直す */
function sync(): void {
  const el = dialog.value
  if (props.open && el && !el.open) el.showModal()
}

watch(() => props.open, sync, { flush: 'post' })
onMounted(sync)
</script>

<template>
  <dialog ref="dialog" class="time-up" :aria-labelledby="messageId" @cancel.prevent @close="sync">
    <p :id="messageId" class="message">時間になりました</p>
    <p class="detail">おつかれさまでした！</p>
    <div class="actions">
      <BigButton v-if="hasResult" @press="emit('result')">結果を見る</BigButton>
      <template v-else>
        <BigButton variant="secondary" @press="emit('top')">ほかの脳トレ</BigButton>
        <BigButton @press="emit('retry')">もう一度やる</BigButton>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.time-up {
  width: min(80vw, 800px);
  max-height: calc(100svh - var(--space-s) * 2);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-xl);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
  background: var(--color-surface);
  color: var(--color-text);
  text-align: center;
}

.time-up::backdrop {
  background: var(--color-overlay);
}

.message {
  word-break: auto-phrase;
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
}

.detail {
  word-break: auto-phrase;
  margin-top: var(--space-s);
  font-size: var(--font-size-body);
}

.actions {
  display: flex;
  justify-content: center;
  gap: calc(var(--space-button-gap) * 2);
  margin-top: var(--space-l);
}

/* 低い画面：余白を詰め、ボタンまでダイアログの中に収める */
@media (max-height: 559px) {
  .time-up {
    padding: var(--space-m);
  }

  .actions {
    margin-top: var(--space-m);
  }
}

/* せまい画面：幅を広げ、ボタンを縦に並べる */
@media (max-width: 599px) {
  .time-up {
    width: calc(100vw - var(--space-s) * 2);
    max-width: none;
    padding: var(--space-m);
  }

  .actions {
    flex-direction: column;
  }
}
</style>
