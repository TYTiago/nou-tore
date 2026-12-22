<script setup lang="ts">
import BigButton from '@/components/BigButton.vue'

/** 文字のボタンの盤。横向きは 9 列 × 4 段、縦向きは 6 列 × 6 段 */
defineProps<{
  /** ボタンに出す文字（表示順） */
  letters: readonly string[]
  /** 選んで不正解だった文字（押せないようにする） */
  triedLetters: readonly string[]
  disabled: boolean
}>()
const emit = defineEmits<{ select: [letter: string] }>()
</script>

<template>
  <div class="letter-board">
    <div class="keys">
      <BigButton
        v-for="letter in letters"
        :key="letter"
        variant="secondary"
        class="key"
        :disabled="disabled || triedLetters.includes(letter)"
        @press="emit('select', letter)"
      >
        {{ letter }}
      </BigButton>
    </div>
  </div>
</template>

<style scoped>
/* 横の間隔を、この幅から決める */
.letter-board {
  container-type: inline-size;
  width: 100%;
}

.keys {
  --columns: 9;
  /* 幅が足りないときは、ボタンの幅より先に間隔を縮める */
  --column-gap: clamp(
    var(--board-gap-min),
    (100cqw - var(--letter-key-width-min) * var(--columns)) / (var(--columns) - 1),
    var(--space-m)
  );

  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: var(--letter-key-row-gap) var(--column-gap);
}

/* BigButton の大きさ・余白・文字の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.keys > .key {
  /* 間隔が狭いときに、となりのボタンと当たり判定が重ならないようにする */
  --hit-area-extra: min(var(--space-xs), var(--letter-key-row-gap) / 2, var(--column-gap) / 2);

  min-width: auto;
  min-height: auto;
  height: var(--letter-key-height);
  padding: 0;
  font-size: var(--font-size-letter-key);
  line-height: 1;
}

@media (orientation: portrait) {
  .keys {
    --columns: 6;
  }
}
</style>
