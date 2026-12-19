<script setup lang="ts">
import { onMounted, useId, useTemplateRef, watch } from 'vue'
import BigButton from './BigButton.vue'

/**
 * 確認ダイアログ。取り消せない操作の前に出す。
 * 誤って閉じないよう、背景のタップでは閉じない（「もどる」ボタンか戻るキーで閉じる）。
 */
const props = defineProps<{
  open: boolean
  message: string
  /** 補足（例：「今日の成果は消えます」） */
  detail?: string
  confirmLabel: string
  cancelLabel: string
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const messageId = useId()

function sync(open: boolean): void {
  const el = dialog.value
  if (!el) return
  if (open && !el.open) el.showModal()
  if (!open && el.open) el.close()
}

watch(() => props.open, sync, { flush: 'post' })
onMounted(() => sync(props.open))

/** Esc キー・端末の戻る操作で閉じようとしたとき */
function onCancel(event: Event): void {
  event.preventDefault()
  emit('cancel')
}
</script>

<template>
  <dialog ref="dialog" class="confirm-dialog" :aria-labelledby="messageId" @cancel="onCancel">
    <p :id="messageId" class="message">{{ message }}</p>
    <p v-if="detail" class="detail">{{ detail }}</p>
    <div class="actions">
      <BigButton variant="secondary" @press="emit('cancel')">{{ cancelLabel }}</BigButton>
      <BigButton @press="emit('confirm')">{{ confirmLabel }}</BigButton>
    </div>
    <p class="guide">▶ どちらかのボタンを押してください</p>
  </dialog>
</template>

<style scoped>
.confirm-dialog {
  width: min(80vw, 800px);
  padding: var(--space-xl);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
  background: var(--color-surface);
  color: var(--color-text);
  text-align: center;
}

.confirm-dialog::backdrop {
  background: var(--color-overlay);
}

.message {
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
}

.detail {
  margin-top: var(--space-s);
  font-size: var(--font-size-body);
  color: var(--color-text-sub);
}

.actions {
  display: flex;
  justify-content: center;
  gap: calc(var(--space-button-gap) * 2);
  margin-top: var(--space-l);
}

.guide {
  margin-top: var(--space-l);
  font-size: var(--font-size-body);
  color: var(--color-text-sub);
}
</style>
