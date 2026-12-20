<script setup lang="ts">
import type { Hand } from '../types'

/**
 * じゃんけんの手の絵（自作の SVG）。大きさは親の CSS で決める。
 * 形（指の本数）でひと目で区別できる単純な絵にする。手の名前は使う側で必ず文字でも添える。
 */
defineProps<{
  hand: Hand
}>()
</script>

<template>
  <svg class="janken-hand-icon" viewBox="0 0 100 100" aria-hidden="true">
    <!-- 手首 -->
    <rect x="36" y="78" width="28" height="18" rx="4" />

    <template v-if="hand === 'rock'">
      <!-- グー：にぎりこぶし（手のひら＋曲げた指 4 本＋前を横切る親指） -->
      <rect x="20" y="30" width="60" height="52" rx="16" />
      <rect x="20" y="22" width="15" height="24" rx="7.5" />
      <rect x="35" y="20" width="15" height="26" rx="7.5" />
      <rect x="50" y="20" width="15" height="26" rx="7.5" />
      <rect x="65" y="24" width="15" height="22" rx="7.5" />
      <rect x="24" y="50" width="38" height="15" rx="7.5" />
    </template>

    <template v-else-if="hand === 'scissors'">
      <!-- チョキ：人さし指と中指を V 字に伸ばす -->
      <rect x="28" y="6" width="15" height="48" rx="7.5" transform="rotate(-14 35.5 50)" />
      <rect x="52" y="6" width="15" height="48" rx="7.5" transform="rotate(14 59.5 50)" />
      <rect x="22" y="42" width="58" height="40" rx="16" />
      <rect x="54" y="40" width="24" height="18" rx="9" />
      <rect x="24" y="56" width="36" height="15" rx="7.5" />
    </template>

    <template v-else>
      <!-- パー：指 5 本を開く -->
      <rect x="25" y="12" width="12" height="40" rx="6" transform="rotate(-8 31 50)" />
      <rect x="39" y="4" width="12" height="46" rx="6" />
      <rect x="53" y="6" width="12" height="44" rx="6" />
      <rect x="66" y="14" width="12" height="38" rx="6" transform="rotate(8 72 50)" />
      <rect x="14" y="42" width="12" height="32" rx="6" transform="rotate(-30 20 62)" />
      <rect x="22" y="40" width="56" height="44" rx="16" />
    </template>
  </svg>
</template>

<style scoped>
/* 大きさは使う側で決める（ここで指定すると、使う側の指定より優先されることがある） */
.janken-hand-icon {
  display: block;
  fill: var(--color-janken-hand-fill);
  stroke: var(--color-janken-hand-line);
  stroke-width: 4;
  stroke-linejoin: round;
}
</style>
