<script setup lang="ts">
import { RouterView } from 'vue-router'
import UpdateNotice from '@/components/UpdateNotice.vue'
import ScrollMoreHint from '@/components/ScrollMoreHint.vue'
</script>

<template>
  <RouterView />
  <UpdateNotice />
  <ScrollMoreHint />
</template>
