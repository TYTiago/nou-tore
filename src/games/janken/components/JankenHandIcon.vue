<script setup lang="ts">
import type { Hand } from '../types'

/**
 * じゃんけんの手の絵（public/img/janken/）。大きさは親の CSS で決める。
 * 画面に手の名前は出さないので、読み上げ用の名前は使う側で付ける（aria-label）。
 */
defineProps<{
  hand: Hand
}>()

const base = import.meta.env.BASE_URL
</script>

<template>
  <img
    class="janken-hand-icon"
    :src="`${base}img/janken/${hand}.webp`"
    alt=""
    width="480"
    height="480"
    draggable="false"
  />
</template>

<style scoped>
/* 大きさは使う側で決める（ここで指定すると、使う側の指定より優先されることがある） */
.janken-hand-icon {
  display: block;
  object-fit: contain;
}
</style>
