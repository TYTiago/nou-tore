<script setup lang="ts">
import { computed } from 'vue'
import { DRAW_LABEL, MODEL_LABEL } from '../constants'
import { boardExtent } from '../logic'
import type { Dot, Figure, Segment } from '../types'
import DotCopyDrawBoard from './DotCopyDrawBoard.vue'
import DotGridFigure from './DotGridFigure.vue'

/**
 * お手本の盤と描く盤を並べ、画面に合わせて 2 つの盤の大きさを決める（設計書 6.2）。
 * 横向き：横に並べる／縦向き：上にお手本・下に描く盤／低い画面：横に並べ、盤の名前を左に縦書きで置く。
 * 描く盤を先に決め（点の間かく 48px 以上）、お手本はその残りの大きさにする。状態は持たない。
 */
const props = defineProps<{
  /** 1 辺の点の数 */
  size: number
  model: Figure
  lines: Figure
  selected: Dot | null
  disabled: boolean
  done: boolean
}>()
const emit = defineEmits<{
  draw: [segments: readonly Segment[]]
  tapDot: [dot: Dot]
}>()

/** 盤の 1 辺の長さ（点の間かくの何倍か）。CSS の盤の大きさの式に使う */
const areaStyle = computed(() => ({ '--dot-extent': boardExtent(props.size) }))
</script>

<template>
  <div class="dot-copy-boards" :style="areaStyle">
    <div class="layout">
      <div class="panel">
        <p class="label">{{ MODEL_LABEL }}</p>
        <div class="board board--model">
          <DotGridFigure :size="size" :lines="model" tone="model" :label="MODEL_LABEL" />
        </div>
      </div>
      <div class="panel">
        <p class="label">{{ DRAW_LABEL }}</p>
        <div class="board board--draw">
          <DotCopyDrawBoard
            :size="size"
            :lines="lines"
            :selected="selected"
            :disabled="disabled"
            :done="done"
            @draw="(segments) => emit('draw', segments)"
            @tap-dot="(dot) => emit('tapDot', dot)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/*
 * 記号（設計書 6.2）
 * --label：盤の名前の高さ（低い画面では幅）／--gap：2 つの盤の間
 * --s-eq：同じ大きさで入る 1 辺／--draw-side：描く盤の 1 辺／--model-side：お手本の盤の 1 辺
 */
.dot-copy-boards {
  --label: var(--dot-copy-label-size);
  --gap: var(--space-xl);

  display: flex;
  flex: 1;
  align-self: stretch;
  /*
   * 描く盤の点の間かくを基準の 80px にした高さか、1 画面に収まる高さの小さいほうを最小にする。
   * 画面が広ければ、残りの高さいっぱいに広がる
   */
  min-height: min(
    var(--label) + var(--dot-extent) * var(--dot-copy-spacing-standard),
    var(--board-max-height)
  );
  /* 盤の大きさを、この要素の幅・高さから決める（盤との間にほかのコンテナを置かない） */
  container-type: size;
}

/* cqw・cqh をこの要素の親（.dot-copy-boards）で解決させるため、式は子で定義する */
.layout {
  --s-min: calc(var(--dot-extent) * var(--board-item-min));
  --s-max: calc(var(--dot-extent) * var(--dot-copy-spacing-max));
  --s-eq: min((100cqw - var(--gap)) / 2, 100cqh - var(--label));
  --draw-side: min(var(--s-max), max(var(--s-eq), min(var(--s-min), 100cqh - var(--label))));
  --model-side: min(var(--draw-side), 100cqw - var(--gap) - var(--draw-side));

  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: var(--gap);
  min-width: 0;
}

.panel {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.label {
  box-sizing: border-box;
  height: var(--label);
  padding-bottom: var(--space-xs);
  color: var(--color-text);
  font-size: var(--font-size-small);
  font-weight: var(--font-weight-bold);
  line-height: var(--dot-copy-label-line-height);
  white-space: nowrap;
}

.board {
  box-sizing: border-box;
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--button-radius);
}

.board--model {
  width: var(--model-side);
  height: var(--model-side);
  background: var(--color-surface);
}

.board--draw {
  width: var(--draw-side);
  height: var(--draw-side);
  background: var(--color-dot-copy-draw-bg);
}

/* 縦向き：上にお手本、下に描く盤 */
@media (orientation: portrait) {
  .dot-copy-boards {
    --gap: var(--space-m);

    min-height: min(
      2 * var(--label) + var(--gap) + 2 * var(--dot-extent) * var(--dot-copy-spacing-standard),
      var(--board-max-height)
    );
  }

  .layout {
    --s-eq: min(100cqw, (100cqh - 2 * var(--label) - var(--gap)) / 2);
    --draw-side: min(var(--s-max), max(var(--s-eq), min(var(--s-min), 100cqw)));
    --model-side: min(var(--draw-side), 100cqh - 2 * var(--label) - var(--gap) - var(--draw-side));

    flex-direction: column;
  }
}

/* 低い画面（スマホの横向きなど）：横に並べ、盤の名前を盤の左に縦書きで置く（高さを盤に使う） */
@media (max-height: 559px) {
  .dot-copy-boards {
    --gap: var(--space-m);

    min-height: min(var(--dot-extent) * var(--dot-copy-spacing-standard), var(--board-max-height));
  }

  .layout {
    --s-eq: min((100cqw - var(--gap) - 2 * var(--label)) / 2, 100cqh);
    --draw-side: min(var(--s-max), max(var(--s-eq), min(var(--s-min), 100cqh)));
    --model-side: min(var(--draw-side), 100cqw - var(--gap) - 2 * var(--label) - var(--draw-side));

    flex-direction: row;
  }

  .panel {
    flex-direction: row;
  }

  .label {
    width: var(--label);
    height: auto;
    padding: 0 var(--space-xs) 0 0;
    writing-mode: vertical-rl;
  }
}
</style>
