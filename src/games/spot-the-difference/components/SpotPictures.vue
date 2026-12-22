<script setup lang="ts">
import { computed } from 'vue'
import { remainingDifferences } from '../logic'
import type { RelativePoint, SpotPuzzle } from '../types'
import SpotPicture from './SpotPicture.vue'

/**
 * A・B の 2 まいの絵の置き場所。どの端末でも 2 まいが同時に 1 画面に入る大きさにする（設計書 6.2）。
 * A・B は同じ座標なので、どちらの絵のタップも同じ tap で知らせる。
 */
const props = defineProps<{
  puzzle: SpotPuzzle
  foundIds: readonly string[]
  /** 「こたえを 見る」のあと（まだ見つけていないちがいに点線の印を出す） */
  revealed: boolean
  disabled: boolean
}>()
const emit = defineEmits<{ tap: [point: RelativePoint] }>()

const base = import.meta.env.BASE_URL

const found = computed(() =>
  props.puzzle.differences.filter((d) => props.foundIds.includes(d.id)).map((d) => d.area),
)
const missed = computed(() =>
  props.revealed ? remainingDifferences(props.puzzle, props.foundIds).map((d) => d.area) : [],
)
const pictures = computed(() => [
  { key: 'a', src: `${base}${props.puzzle.imageA}`, alt: `A の え：${props.puzzle.scene}` },
  { key: 'b', src: `${base}${props.puzzle.imageB}`, alt: `B の え：${props.puzzle.scene}` },
])
const aspectStyle = computed(() => ({
  '--spot-aspect': String(props.puzzle.width / props.puzzle.height),
}))
</script>

<template>
  <div class="spot-pictures" :style="aspectStyle">
    <div class="layout">
      <SpotPicture
        v-for="picture in pictures"
        :key="picture.key"
        class="picture"
        :src="picture.src"
        :alt="picture.alt"
        :width="puzzle.width"
        :height="puzzle.height"
        :found="found"
        :missed="missed"
        :disabled="disabled"
        @tap="emit('tap', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
/*
 * 記号（設計書 6.2）
 * --spot-aspect：絵の幅÷高さ（組ごとに style で渡す）／--w：1 まいの幅
 */
.spot-pictures {
  display: flex;
  flex: 1;
  align-self: stretch;
  /* container-type: size は内容の高さを持たないため、最小の高さを付ける。画面が広ければ残りの高さいっぱいに広がる */
  min-height: min(var(--spot-picture-min-height), var(--board-max-height));
  /* 絵の大きさを、この要素の幅・高さから決める（絵との間にほかのコンテナを置かない） */
  container-type: size;
}

/* cqw・cqh をこの要素の親（.spot-pictures）で解決させるため、式は子で定義する */
.layout {
  /* 横に並べる：幅を 2 等分した幅か、高さいっぱいにしたときの幅の小さいほう */
  --w: min((100cqw - var(--spot-gap)) / 2, 100cqh * var(--spot-aspect));

  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: var(--spot-gap);
  min-width: 0;
}

.picture {
  flex: none;
  width: var(--w);
}

/* 縦向き（タブレット・スマホ）：上に A、下に B（横に並べるより 1 まいが大きくなるため） */
@media (orientation: portrait) {
  .spot-pictures {
    min-height: min(2 * var(--spot-picture-min-height) + var(--spot-gap), var(--board-max-height));
  }

  .layout {
    --w: min(100cqw, (100cqh - var(--spot-gap)) / 2 * var(--spot-aspect));

    flex-direction: column;
  }
}
</style>
