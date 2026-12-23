<script setup lang="ts">
import { nextTick, ref, useId, useTemplateRef } from 'vue'
import BigButton from './BigButton.vue'
import { PLAY_MODE_IDS, PLAY_MODE_LABELS, type PlayModeId } from '@/types/playMode'

/**
 * トップ画面の、遊び方（モード）のプルダウン。ボタンに今のモードを出し、押すと下に一覧が開く。
 * 選ぶ・外側を押す・Esc で閉じる。選んでいるものは色と「●」で示す。
 */
defineProps<{ modelValue: PlayModeId }>()
const emit = defineEmits<{ 'update:modelValue': [mode: PlayModeId] }>()

const open = ref(false)
const panelId = useId()
const root = useTemplateRef<HTMLElement>('root')

/** 閉じて、開くボタンにフォーカスをもどす（一覧と一緒にフォーカスが消えないように） */
function close(): void {
  open.value = false
  void nextTick(() => root.value?.querySelector<HTMLElement>('.trigger')?.focus())
}

function select(mode: PlayModeId): void {
  emit('update:modelValue', mode)
  close()
}
</script>

<template>
  <div ref="root" class="mode-picker" @keydown.esc="close">
    <BigButton
      variant="secondary"
      class="trigger"
      :aria-expanded="open"
      :aria-controls="panelId"
      @press="open = !open"
    >
      <span class="trigger-label">
        <span class="trigger-name">モード：</span>{{ PLAY_MODE_LABELS[modelValue] }}
        <span class="arrow" :class="{ 'is-open': open }" aria-hidden="true"></span>
      </span>
    </BigButton>

    <!-- 開いている間は、外側を押しても閉じるだけにする（下のゲームのボタンを押してしまわないように） -->
    <div v-if="open" class="backdrop" @click="close"></div>
    <div v-if="open" :id="panelId" class="panel" role="group" aria-label="モードをえらぶ">
      <BigButton
        v-for="id in PLAY_MODE_IDS"
        :key="id"
        :variant="id === modelValue ? 'primary' : 'secondary'"
        :aria-pressed="id === modelValue"
        class="mode"
        @press="select(id)"
      >
        <span class="mode-content">
          <!-- 印の場所はいつも空けておき、文字の始まりをそろえる -->
          <span
            class="mark"
            :class="{ 'is-selected': id === modelValue }"
            aria-hidden="true"
          ></span>
          {{ PLAY_MODE_LABELS[id] }}
        </span>
      </BigButton>
    </div>
  </div>
</template>

<style scoped>
.mode-picker {
  position: relative;
}

/* BigButton の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.mode-picker > .trigger {
  min-width: auto;
  padding-inline: var(--space-m);
}

.trigger-label,
.mode-content {
  display: flex;
  align-items: center;
  white-space: nowrap;
}

/* 下向きの三角（開いているときは上向き） */
.arrow {
  flex: none;
  width: var(--mode-mark-size);
  height: calc(var(--mode-mark-size) * 0.7);
  margin-left: var(--space-s);
  background: currentcolor;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.arrow.is-open {
  transform: scaleY(-1);
}

.backdrop {
  position: fixed;
  z-index: 10;
  inset: 0;
}

.panel {
  position: absolute;
  z-index: 11;
  top: calc(100% + var(--space-xs));
  right: 0;
  display: grid;
  gap: var(--space-m);
  /* 開くボタンより文字が長くても、中身に合わせて広げる */
  width: max-content;
  min-width: 100%;
  padding: var(--space-xs);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
  background: var(--color-surface);
  box-shadow: var(--shadow-card-lifted);
}

.panel > .mode {
  align-items: flex-start;
  min-width: 0;
  padding-inline: var(--space-m);
}

.mode-content {
  gap: var(--space-s);
}

.mark {
  flex: none;
  width: var(--mode-mark-size);
  height: var(--mode-mark-size);
  border-radius: 50%;
}

.mark.is-selected {
  background: currentcolor;
}

/* スマホの横向き：縦に 4 つ入らないので、2 列にする */
@media (max-height: 479px) {
  .panel {
    grid-template-columns: repeat(2, auto);
  }
}

/* せまい画面：「モード：」を省き、「今日の成果」と幅 360px に並べる */
@media (max-width: 599px) {
  .mode-picker > .trigger {
    padding-inline: var(--space-xs);
  }

  .trigger-name {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }

  .arrow {
    margin-left: var(--space-xs);
  }
}
</style>
