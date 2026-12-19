<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import ConfirmDialog from './ConfirmDialog.vue'

/**
 * 新しい版が公開されたときのお知らせ。
 * ゲームの途中で再読み込みしないよう、トップ画面と今日の成果画面でだけ表示する。
 * （今日の成果は sessionStorage にあるので、更新しても消えない）
 */
const SAFE_ROUTE_NAMES: readonly string[] = ['top', 'today']

const { needRefresh, updateServiceWorker } = useRegisterSW()
const route = useRoute()
const dismissed = ref(false)

const open = computed(
  () =>
    needRefresh.value &&
    !dismissed.value &&
    typeof route.name === 'string' &&
    SAFE_ROUTE_NAMES.includes(route.name),
)

function update(): void {
  void updateServiceWorker()
}
</script>

<template>
  <ConfirmDialog
    :open="open"
    message="新しい版があります。更新しますか？"
    detail="更新すると画面が読み込み直されます。今日の成果は消えません。"
    confirm-label="更新する"
    cancel-label="あとで"
    @confirm="update"
    @cancel="dismissed = true"
  />
</template>
