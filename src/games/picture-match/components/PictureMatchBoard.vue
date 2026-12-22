<script setup lang="ts">
import BigButton from '@/components/BigButton.vue'
import type { CardView, MatchCard } from '../types'

/**
 * カードの盤。めくれるとき（interactive）の裏のカードだけをボタンにし、
 * それ以外は同じ大きさの平らな四角にして、押せる見た目にしない。同じ絵かどうかの判定は親が行う。
 * 縦向きでは縦と横を入れかえて並べる（CSS だけで行う。となりどうしのカードは、となりどうしのまま）
 */
const props = defineProps<{
  cards: readonly MatchCard[]
  /** cards と同じ順 */
  views: readonly CardView[]
  /** 横向きのときの並び */
  cols: number
  rows: number
  interactive: boolean
}>()
const emit = defineEmits<{ flip: [cardId: number] }>()

const viewOf = (index: number): CardView => props.views[index] ?? 'back'

function onPress(cardId: number): void {
  if (!props.interactive) return
  emit('flip', cardId)
}
</script>

<template>
  <div class="board-area" :style="{ '--landscape-cols': cols, '--landscape-rows': rows }">
    <div class="board">
      <template v-for="(card, index) in cards" :key="card.id">
        <BigButton
          v-if="interactive && viewOf(index) === 'back'"
          class="card"
          :data-card="card.id"
          @press="onPress(card.id)"
        >
          <span class="pattern" aria-hidden="true"></span>
          <span class="sr-only">{{ index + 1 }}ばんめの カード、うらむき</span>
        </BigButton>
        <div v-else class="card card--flat" :class="`card--${viewOf(index)}`" :data-card="card.id">
          <template v-if="viewOf(index) === 'back'">
            <span class="pattern" aria-hidden="true"></span>
            <span class="sr-only">{{ index + 1 }}ばんめの カード、うらむき</span>
          </template>
          <template v-else>
            <span class="emoji" aria-hidden="true">{{ card.item.emoji }}</span>
            <span class="name">{{ card.item.name }}</span>
            <span v-if="viewOf(index) === 'matched'" class="sr-only">、そろいました</span>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
/*
 * 置き場所の大きさ（cqw・cqh）から、間隔とカードの大きさを決める。
 * 最小の高さは、いちばん小さいカードが入る高さか 1 画面に収まる高さの小さいほう。画面が広ければ残りいっぱいに広がる。
 * 中のカードの高さは cqh で決まり、置き場所に高さを与えないので、最小の高さを flex-basis にも入れる
 */
.board-area {
  --cols: var(--landscape-cols);
  --rows: var(--landscape-rows);
  --standard-hit-extra: var(--hit-area-extra);
  --area-min-height: min(
    var(--rows) * var(--picture-match-card-min-height) + (var(--rows) - 1) * var(--space-m),
    var(--board-max-height)
  );

  display: grid;
  place-items: center;
  flex: 1 0 var(--area-min-height);
  align-self: stretch;
  min-height: var(--area-min-height);
  container-type: size;
}

.board {
  /* 細長くなりすぎないようにする、縦横の比の上限 */
  --max-ratio: 1.3;
  /* 間隔は --picture-match-gap。カードが最小の大きさを下回るときだけ狭くする */
  --gap-x: clamp(
    var(--board-gap-min),
    (100cqw - var(--cols) * var(--picture-match-card-min-width)) / (var(--cols) - 1),
    var(--picture-match-gap)
  );
  --gap-y: clamp(
    var(--board-gap-min),
    (100cqh - var(--rows) * var(--picture-match-card-min-height)) / (var(--rows) - 1),
    var(--picture-match-gap)
  );
  --fit-w: calc((100cqw - var(--gap-x) * (var(--cols) - 1)) / var(--cols));
  --fit-h: calc((100cqh - var(--gap-y) * (var(--rows) - 1)) / var(--rows));
  --card-w: min(var(--fit-w), var(--fit-h) * var(--max-ratio), var(--picture-match-card-max));
  --card-h: min(var(--fit-h), var(--fit-w) * var(--max-ratio), var(--picture-match-card-max));
  /* 当たり判定の広げ方は、となりのカードと重ならない量まで */
  --hit-area-extra: min(var(--standard-hit-extra), var(--gap-x) * 0.4, var(--gap-y) * 0.4);

  display: grid;
  grid-template-columns: repeat(var(--cols), var(--card-w));
  grid-template-rows: repeat(var(--rows), var(--card-h));
  gap: var(--gap-y) var(--gap-x);
}

/* BigButton と平らなカードの大きさをそろえる（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.board > .card {
  position: relative;
  width: var(--card-w);
  min-width: auto;
  height: var(--card-h);
  min-height: auto;
  padding: 0;
}

.card--flat {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-surface);
}

/* めくれないときの裏：BigButton（primary）と同じ色で、影を付けない */
.card--back {
  border-color: var(--color-primary);
  background: var(--color-primary);
}

/* そろったカード：正解の色と太い枠（枠は内側に足し、カードの大きさを変えない） */
.card--matched {
  border-color: var(--color-correct);
  background: var(--color-correct-bg);
  box-shadow: inset 0 0 0 var(--button-border-width) var(--color-correct);
}

/* 裏の模様 */
.pattern {
  position: absolute;
  inset: var(--space-xs);
  border: var(--button-border-width) solid var(--color-on-primary);
  border-radius: var(--space-xs);
}

.emoji {
  font-family: var(--font-family-emoji);
  font-size: min(var(--card-h) * 0.5, var(--card-w) * 0.6);
  line-height: 1;
}

.name {
  font-size: clamp(
    var(--board-font-min),
    min(var(--card-w) * 0.28, var(--card-h) * 0.2),
    var(--font-size-heading)
  );
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
  white-space: nowrap;
}

/* 縦向き：縦と横を入れかえ、上から下へ並べる */
@media (orientation: portrait) {
  .board-area {
    --cols: var(--landscape-rows);
    --rows: var(--landscape-cols);
  }

  .board {
    grid-auto-flow: column;
  }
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
