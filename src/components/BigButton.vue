<script setup lang="ts">
import { ref } from 'vue'
import { useTapGuard } from '@/composables/useTapGuard'

/**
 * 大きいボタン。すべてのボタンはこの部品を使う。
 * 押すと押下表示を出し、少し待ってから press を出す。連打・続けての誤タップは無視する。
 */
const props = withDefaults(
  defineProps<{
    /** primary：青（基本）／secondary：白地に青／accent：オレンジ（判定など、ほかと区別して目立たせたいボタン） */
    variant?: 'primary' | 'secondary' | 'accent'
    disabled?: boolean
    /** 横幅いっぱいに広げる */
    block?: boolean
    /**
     * 正解のボタンであることを示す（正解の色・太い枠・中身を囲む輪）。disabled と一緒でも灰色にしない。
     * 押せるかどうかは disabled で決める
     */
    marked?: boolean
  }>(),
  { variant: 'primary', disabled: false, block: false, marked: false },
)
const emit = defineEmits<{ press: [] }>()

const { press } = useTapGuard()
const pressed = ref(false)

function onClick(): void {
  if (props.disabled) return
  void press(
    (value) => {
      pressed.value = value
    },
    () => emit('press'),
  )
}
</script>

<template>
  <button
    type="button"
    class="big-button"
    :class="[
      `big-button--${variant}`,
      { 'is-pressed': pressed, 'is-block': block, 'is-marked': marked },
    ]"
    :disabled="disabled"
    @click="onClick"
  >
    <slot />
    <template v-if="marked">
      <span class="marked-sign" aria-hidden="true"></span>
      <span class="sr-only">正解</span>
    </template>
  </button>
</template>

<style scoped>
.big-button {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  min-height: var(--button-min-height);
  min-width: var(--button-min-width);
  padding: var(--space-xs) var(--button-padding-x);
  border: var(--button-border-width) solid var(--color-primary);
  border-radius: var(--button-radius);
  font-size: var(--font-size-button);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  cursor: pointer;
  user-select: none;
  box-shadow: 0 4px 0 var(--color-primary-pressed);
  transition:
    transform var(--duration-fast),
    box-shadow var(--duration-fast),
    background-color var(--duration-fast);
}

/* 当たり判定を見た目より広げる */
.big-button::after {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--hit-area-extra));
}

.big-button--primary {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.big-button--secondary {
  background: var(--color-secondary-bg);
  color: var(--color-on-secondary);
}

.big-button--accent {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
  box-shadow: 0 4px 0 var(--color-accent-pressed);
}

/* 押したことがわかる表示（沈み込み＋色の変化） */
.big-button:active,
.big-button.is-pressed {
  transform: translateY(4px);
  box-shadow: 0 0 0 var(--color-primary-pressed);
}

.big-button--primary:active,
.big-button--primary.is-pressed {
  background: var(--color-primary-pressed);
}

.big-button--secondary:active,
.big-button--secondary.is-pressed {
  background: var(--color-secondary-pressed);
}

.big-button--accent:active,
.big-button--accent.is-pressed {
  background: var(--color-accent-pressed);
}

/* 押せないときは、どの色のボタンもはっきりした灰色にする */
.big-button:disabled {
  border-color: var(--color-disabled-border);
  background: var(--color-disabled-bg);
  color: var(--color-on-disabled);
  box-shadow: none;
  transform: none;
  cursor: not-allowed;
}

/* 正解のボタン。押せないときも灰色にせず、正解の色・太い枠・輪で示す（色だけに頼らない） */
.big-button.is-marked {
  border-color: var(--color-correct);
  background: var(--color-correct-bg);
  color: var(--color-correct);
  /* 枠の外側にもう 1 本線を足して太く見せる（ボタンの大きさを変えず、まわりを動かさない） */
  box-shadow: 0 0 0 var(--button-border-width) var(--color-correct);
}

.marked-sign {
  /* プリントの丸つけのように、中身（数字など）を輪で囲む */
  position: absolute;
  inset: var(--space-xs) var(--space-s);
  border: var(--button-border-width) solid currentcolor;
  border-radius: 50%;
  pointer-events: none;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.is-block {
  width: 100%;
}
</style>
