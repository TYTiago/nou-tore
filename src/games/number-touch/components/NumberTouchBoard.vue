<script setup lang="ts">
import BigButton from '@/components/BigButton.vue'
import { isTapped } from '../logic'
import type { NumberTouchLayout } from '../types'

/**
 * 数字の盤面。数字のボタンをマス目に置き、マスの中で少しずらす。
 * 押した数字（nextNumber より小さい数字）は灰色＋✓ で示す。正しい数字かどうかの判定は親が行う。
 * せまい画面（スマホの縦向き）では、マス目の縦と横を入れかえて表示する（横 6 マスが入らないため。CSS だけで行う）
 */
const props = defineProps<{
  layout: NumberTouchLayout
  /** 次に押す数字。これより小さい数字を「押した」として表示する */
  nextNumber: number
  /** すべての数字を押せないようにする（クリアしたあと） */
  disabled: boolean
}>()
const emit = defineEmits<{ tap: [value: number] }>()

function onPress(value: number): void {
  if (props.disabled) return
  emit('tap', value)
}
</script>

<template>
  <div class="board" :style="{ '--cols': layout.grid.cols, '--rows': layout.grid.rows }">
    <BigButton
      v-for="item in layout.items"
      :key="item.value"
      variant="secondary"
      class="number"
      :style="{ '--col': item.col, '--row': item.row, '--dx': item.dx, '--dy': item.dy }"
      :disabled="disabled || isTapped(item.value, nextNumber)"
      @press="onPress(item.value)"
    >
      {{ item.value }}
      <template v-if="isTapped(item.value, nextNumber)">
        <span class="check" aria-hidden="true">✓</span>
        <span class="sr-only">おしました</span>
      </template>
    </BigButton>
  </div>
</template>

<style scoped>
/*
 * マスの大きさを盤面の大きさ（cqw・cqh）から求め、ボタンの直径とずらせる量を決める。
 * 隣のマスの数字がこちらへずれても、当たり判定どうしの間が --space-button-gap 以上残るようにする。
 * 置き場所は、基準の大きさで入る高さか 1 画面に（「つぎは」と一緒に）収まる高さの小さいほうを最小にし、
 * 画面が広ければ残りいっぱいに広がる
 */
.board {
  /* 当たり判定どうしの間を空けるのに必要な分 */
  --spacing: calc(var(--hit-area-extra) * 2 + var(--space-button-gap));
  /* 表示の段の数（せまい画面では --cols） */
  --display-rows: var(--rows);

  --board-min-height: min(
    var(--display-rows) * (var(--number-touch-button-min) + var(--spacing)),
    var(--board-max-height) - var(--number-touch-hint-height)
  );

  position: relative;
  /*
   * 最小の高さを flex-basis にも入れる。min-height だけだと、問題の枠の高さが内容で決まるとき（スマホなど）、
   * 中のボタンの位置を決める cqh が 0 になる（中身がすべて絶対配置のため）
   */
  flex: 1 0 var(--board-min-height);
  align-self: stretch;
  min-height: var(--board-min-height);
  container-type: size;

  --cell-w: calc(100cqw / var(--cols));
  --cell-h: calc(100cqh / var(--rows));
  /*
   * 直径：マスに収まる最大。ただし --number-touch-button-max まで。
   * 前の項が基準の大きさ（間を --spacing あける）の式。入らないとき（スマホなど）だけ、
   * 後ろの項（ボタン：間 ＝ 80：40 の割合のまま小さくする）が大きくなる。下限は --board-item-min
   */
  --size: clamp(
    var(--board-item-min),
    max(
      min(var(--cell-w), var(--cell-h)) - var(--spacing),
      min(var(--cell-w), var(--cell-h)) * 2 / 3
    ),
    var(--number-touch-button-max)
  );
  --jitter-x: max(0px, (var(--cell-w) - var(--size) - var(--spacing)) / 2);
  --jitter-y: max(0px, (var(--cell-h) - var(--size) - var(--spacing)) / 2);
}

/* BigButton の大きさ・形・文字の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.board > .number {
  position: absolute;
  left: calc((var(--col) + 0.5) * var(--cell-w) + var(--dx) * var(--jitter-x) - var(--size) / 2);
  top: calc((var(--row) + 0.5) * var(--cell-h) + var(--dy) * var(--jitter-y) - var(--size) / 2);
  width: var(--size);
  min-width: auto;
  height: var(--size);
  min-height: auto;
  padding: 0;
  border-radius: 50%;
  /* ボタンを小さくしたときは、2 けたの数字がはみ出さないよう文字も小さくする（下限 --board-font-min） */
  font-size: max(var(--board-font-min), min(var(--font-size-choice), var(--size) * 0.6));
  line-height: 1;
}

/* 押した数字の右上に重ねる ✓（灰色だけに頼らない） */
.check {
  position: absolute;
  top: calc(-1 * var(--space-xs));
  right: calc(-1 * var(--space-xs));
  display: grid;
  place-items: center;
  /* ボタンを小さくしたときは ✓ の丸も小さくし、数字に重なりすぎないようにする */
  width: min(var(--number-touch-check-size), var(--size) * 0.5);
  height: min(var(--number-touch-check-size), var(--size) * 0.5);
  border: var(--button-border-width) solid var(--color-correct);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-correct);
  font-size: var(--font-size-small);
  line-height: 1;
}

/* せまい画面：マス目の縦と横を入れかえる（横 6 × 縦 2 → 横 2 × 縦 6）。ずらす向きも入れかえる */
@media (max-width: 599px) {
  .board {
    --display-rows: var(--cols);
    --cell-w: calc(100cqw / var(--rows));
    --cell-h: calc(100cqh / var(--cols));
  }

  .board > .number {
    left: calc((var(--row) + 0.5) * var(--cell-w) + var(--dy) * var(--jitter-x) - var(--size) / 2);
    top: calc((var(--col) + 0.5) * var(--cell-h) + var(--dx) * var(--jitter-y) - var(--size) / 2);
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
