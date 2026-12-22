<script setup lang="ts">
import { computed } from 'vue'
import { splitFurigana } from '../logic'
import type { WordEntry } from '../types'

/**
 * ふりがな付きのことば 1 つ。文字の大きさは親から受け継ぐ。
 * 漢字がないことば（「ほどく」）でも文字の下の線がそろうよう、ふりがなの行の高さはいつも取る（<ruby> は使わない）。
 * 読み上げは読みを 1 回だけにする。ボタンの中にも置くので、要素は span だけを使う。
 */
const props = defineProps<{ word: WordEntry }>()

const parts = computed(() => splitFurigana(props.word))
</script>

<template>
  <span class="furigana-word">
    <span class="letters" aria-hidden="true">
      <span class="ruby">{{ parts.ruby }}</span>
      <span class="base">{{ parts.base }}</span>
      <span class="okurigana">{{ parts.okurigana }}</span>
    </span>
    <span class="sr-only">{{ word.reading }}</span>
  </span>
</template>

<style scoped>
.furigana-word {
  --furigana-font-size: max(var(--font-size-small), 0.45em);
  --furigana-line-height: 1.2;

  position: relative;
  display: inline-block;
  /* 行の中に余分な高さを作らない */
  vertical-align: top;
  line-height: var(--furigana-line-height);
  white-space: nowrap;
}

/* 左の列は漢字とふりがなの長いほうの幅にし、となりの文字と重ならないようにする */
.letters {
  display: grid;
  grid-template-areas:
    'ruby .'
    'base okurigana';
  grid-template-rows: calc(var(--furigana-font-size) * var(--furigana-line-height)) auto;
  justify-items: center;
}

.ruby {
  grid-area: ruby;
  font-size: var(--furigana-font-size);
}

.base {
  grid-area: base;
}

.okurigana {
  grid-area: okurigana;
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
