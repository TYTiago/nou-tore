<script setup lang="ts">
import { computed } from 'vue'
import BigButton from '@/components/BigButton.vue'
import { BOARD_MAX_COLS, BOARD_MAX_ROWS, LIT_MARK } from '../constants'
import type { BoardCell, BoardShape, CellView } from '../types'

/**
 * 盤。形どおりにマスを並べ、マスごとの表示（光る・押した・正しい順番）を出す。
 * 答えるとき（interactive）だけ、まだ押していないマスを押せるボタンにする。
 * それ以外のときは平らな四角にし、押せる見た目にしない。正しいかどうかの判定は親が行う
 */
const props = defineProps<{
  shape: BoardShape
  /** shape.cells と同じ順 */
  views: readonly CellView[]
  interactive: boolean
}>()
const emit = defineEmits<{ tap: [cellId: number] }>()

interface CellItem {
  readonly cell: BoardCell
  readonly kind: CellView['kind']
  /** 押した順番・正しい順番（番号を出さないマスは null） */
  readonly order: number | null
  readonly style: { readonly gridColumn: number; readonly gridRow: number }
}

const items = computed<CellItem[]>(() =>
  props.shape.cells.map((cell) => {
    const view = props.views[cell.id] ?? { kind: 'idle' }
    return {
      cell,
      kind: view.kind,
      order: view.kind === 'tapped' || view.kind === 'revealed' ? view.order : null,
      style: { gridColumn: cell.col + 1, gridRow: cell.row + 1 },
    }
  }),
)

function onPress(cellId: number): void {
  if (!props.interactive) return
  emit('tap', cellId)
}
</script>

<template>
  <div class="board-area" :style="{ '--max-cols': BOARD_MAX_COLS, '--max-rows': BOARD_MAX_ROWS }">
    <div class="board" :style="{ '--cols': shape.cols, '--rows': shape.rows }">
      <template v-for="item in items" :key="item.cell.id">
        <!-- 答えるときの、まだ押していないマス -->
        <BigButton
          v-if="interactive && item.kind === 'idle'"
          variant="secondary"
          class="cell"
          :data-cell="item.cell.id"
          :style="item.style"
          @press="onPress(item.cell.id)"
        >
          <span class="sr-only">マス</span>
        </BigButton>
        <!-- 押したマス：灰色＋押した順番の番号 -->
        <BigButton
          v-else-if="item.kind === 'tapped'"
          class="cell"
          :data-cell="item.cell.id"
          :style="item.style"
          disabled
        >
          <span aria-hidden="true">{{ item.order }}</span>
          <span class="sr-only">{{ item.order }}ばんめに おしました</span>
        </BigButton>
        <!-- 押せないときのマス（平らな四角） -->
        <div
          v-else
          class="cell cell--flat"
          :class="`cell--${item.kind}`"
          :data-cell="item.cell.id"
          :style="item.style"
        >
          <template v-if="item.kind === 'lit'">
            <span class="mark" aria-hidden="true">{{ LIT_MARK }}</span>
            <span class="sr-only">ひかっています</span>
          </template>
          <template v-else-if="item.kind === 'revealed'">
            <span aria-hidden="true">{{ item.order }}</span>
            <span class="sr-only">{{ item.order }}ばんめ</span>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
/*
 * マスの大きさは形によらず、BOARD_MAX_COLS × BOARD_MAX_ROWS が入る大きさで固定する
 * （形が変わってもマスの大きさが変わらないように）。
 * マスの間は、広げた当たり判定どうしの間が --space-button-gap 以上残る量にする。
 * 入らないとき（スマホなど）だけ、マスと間を「間 ＝ マスの半分」の割合のまま小さくする（下限 --board-item-min）。
 * 置き場所は、基準の大きさで入る高さか 1 画面に収まる高さの小さいほうを最小にし、画面が広ければ残りいっぱいに広がる
 */
.board-area {
  --standard-gap: calc(var(--hit-area-extra) * 2 + var(--space-button-gap));
  --standard-hit-extra: var(--hit-area-extra);

  display: grid;
  place-items: center;
  flex: 1;
  align-self: stretch;
  min-height: min(
    var(--order-memory-cell-min) * var(--max-rows) + var(--standard-gap) * (var(--max-rows) - 1),
    var(--board-max-height)
  );
  container-type: size;
}

.board {
  /* 前の項が基準の大きさを守る式、後ろの項が割合のまま小さくする式 */
  --cell: clamp(
    var(--board-item-min),
    max(
      min(
        (100cqw - var(--standard-gap) * (var(--max-cols) - 1)) / var(--max-cols),
        (100cqh - var(--standard-gap) * (var(--max-rows) - 1)) / var(--max-rows)
      ),
      min(
        100cqw / (var(--max-cols) + (var(--max-cols) - 1) * 0.5),
        100cqh / (var(--max-rows) + (var(--max-rows) - 1) * 0.5)
      )
    ),
    var(--order-memory-cell-max)
  );
  --gap: min(var(--standard-gap), var(--cell) * 0.5);
  /* 当たり判定の広げ方は、となりのマスと重ならない量まで */
  --hit-area-extra: min(var(--standard-hit-extra), var(--gap) * 0.4);

  display: grid;
  grid-template-columns: repeat(var(--cols), var(--cell));
  grid-template-rows: repeat(var(--rows), var(--cell));
  gap: var(--gap);
}

/* BigButton と平らなマスの大きさをそろえる（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.board > .cell {
  width: var(--cell);
  min-width: auto;
  height: var(--cell);
  min-height: auto;
  padding: 0;
  /* マスを小さくしたときは、番号も小さくする（下限 --board-font-min） */
  font-size: max(var(--board-font-min), min(var(--font-size-choice), var(--cell) * 0.6));
  line-height: 1;
}

.cell--flat {
  display: grid;
  place-items: center;
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-surface);
  font-weight: var(--font-weight-bold);
}

/* 光っているマス：色と ★ の両方で示す。動きは付けずにパッと切り替える */
.cell--lit {
  border-color: var(--order-memory-lit-bg);
  background: var(--order-memory-lit-bg);
  color: var(--color-on-primary);
}

/* 正しい順番：正解の色・太い枠・番号（BigButton の is-marked と同じ見た目を、押せない四角で出す） */
.cell--revealed {
  border-color: var(--color-correct);
  background: var(--color-correct-bg);
  color: var(--color-correct);
  box-shadow: 0 0 0 var(--button-border-width) var(--color-correct);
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
