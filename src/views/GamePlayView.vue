<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import PlayReady from '@/components/PlayReady.vue'
import PlaySession from '@/components/PlaySession.vue'
import { resolvePlaySettings } from '@/games/playSettings'

/** 問題画面。タイムアタックでは「はじめる」を押してから始める（中身は PlaySession） */
const route = useRoute()

// ルーターで検証済み。この画面にいる間は変わらないので、最初に一度だけ取り出す
const settings = resolvePlaySettings(route.params.gameId, route.query)
const isTimed = settings !== undefined && settings.mode.id !== 'normal'

const started = ref(!isTimed)
/** 何回目か（変えると、時計・正答数・問題をまとめて作り直す） */
const round = ref(1)

// 「はじめる」を押してすぐ問題が出るよう、先に読み込む。失敗しても、始めるときにもう一度読み込む
if (settings && isTimed) settings.game.component().catch(() => undefined)

function restart(): void {
  round.value++
  started.value = false
}
</script>

<template>
  <template v-if="settings">
    <PlaySession v-if="started" :key="round" :settings="settings" @restart="restart" />
    <PlayReady v-else :settings="settings" @start="started = true" />
  </template>
</template>
