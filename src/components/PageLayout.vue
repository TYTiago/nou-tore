<script setup lang="ts">
import { useRouter, type RouteLocationRaw } from 'vue-router'
import BigButton from './BigButton.vue'

/**
 * 問題画面以外の共通レイアウト。
 * 上：もどるボタン・タイトル・右端の操作（actions スロット）→ 中央：内容
 * 高さは最小が画面の高さで、内容が多ければ伸びる（画面全体をスクロールする）。
 * 縦向き・幅 949px 以下では、1 行目にもどる（左）と右端の操作、2 行目にタイトルを幅いっぱいに出す。
 */
const props = defineProps<{
  title: string
  /** 指定すると左上に「もどる」ボタンを出す */
  backTo?: RouteLocationRaw
  backLabel?: string
}>()

const router = useRouter()

function goBack(): void {
  if (props.backTo) void router.push(props.backTo)
}
</script>

<template>
  <div class="page-layout">
    <header class="header">
      <BigButton v-if="backTo" variant="secondary" class="back" @press="goBack">
        <span><span aria-hidden="true">◀ </span>{{ backLabel ?? 'もどる' }}</span>
      </BigButton>
      <h1 class="title">{{ title }}</h1>
      <div v-if="$slots.actions" class="actions">
        <slot name="actions" />
      </div>
    </header>

    <main class="content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.page-layout {
  display: grid;
  /* 列は画面の幅より広げない（長いことばも枠の中で折り返す） */
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  gap: var(--space-m);
  min-height: 100svh;
  padding: var(--space-page-y) var(--space-page-x);
}

.header {
  display: flex;
  align-items: center;
  gap: var(--space-m);
  min-height: var(--button-min-height);
}

.back {
  flex-shrink: 0;
  min-width: auto;
}

.title {
  flex: 1;
  /* ことばの途中で改行しない */
  word-break: auto-phrase;
  font-size: var(--font-size-heading);
  line-height: 1.3;
}

.actions {
  display: flex;
  flex-shrink: 0;
  gap: var(--space-m);
}

.content {
  display: flex;
  flex-direction: column;
}

@media (orientation: portrait), (max-width: 949px) {
  .header {
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-template-areas:
      'back . actions'
      'title title title';
    row-gap: var(--space-s);
  }

  .back {
    grid-area: back;
  }

  .title {
    grid-area: title;
  }

  /* 右端の操作が 2 つ以上で 1 行に入らないときは折り返す */
  .actions {
    grid-area: actions;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
}

/* せまい画面：もどると右端の操作が 1 行に入らないときは、右端の操作を次の行に出す。タイトルはいちばん下 */
@media (max-width: 599px) {
  .header {
    display: flex;
    flex-wrap: wrap;
  }

  .actions {
    flex-shrink: 1;
    margin-left: auto;
  }

  .title {
    flex-basis: 100%;
    order: 1;
  }
}
</style>
