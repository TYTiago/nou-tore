<script setup lang="ts">
import ClockFace from './components/ClockFace.vue'
import type { ClockTime } from './types'

/** トップ画面の絵：10 時 10 分の時計（docs/design/game-picture.md） */
const TIME: ClockTime = { hour: 10, minute: 10 }
</script>

<template>
  <ClockFace class="clock-reading-picture" :time="TIME" />
</template>

<style scoped>
.clock-reading-picture {
  width: 100%;
  height: 100%;
}
</style>
