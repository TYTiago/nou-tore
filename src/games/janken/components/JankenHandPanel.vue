<script setup lang="ts">
import { HAND_LABELS } from '../constants'
import type { Hand } from '../types'
import JankenHandIcon from './JankenHandIcon.vue'

/**
 * 「あいて」「あなた」の枠。見出し（左）・手の絵（右）を横 1 行に並べる（例：あいて ［✊］）。
 * 横に並べるのは、縦の高さを手の絵に使い、できるだけ大きく見せるため。手がまだないときは「？」
 * 縦向き・せまい画面では、見出しを上に置く。手の名前は画面に出さず、読み上げだけにする。
 */
defineProps<{
  label: string
  /** null なら「？」（答えが決まるまで） */
  hand: Hand | null
}>()
</script>

<template>
  <figure class="janken-hand-panel">
    <figcaption class="label">{{ label }}</figcaption>
    <div class="frame" :class="{ 'is-empty': hand === null }">
      <!-- 手がないときも絵の場所を取っておき、答えが決まっても枠の大きさが変わらないようにする -->
      <div class="icon-box">
        <JankenHandIcon
          v-if="hand"
          :hand="hand"
          class="icon"
          role="img"
          :aria-label="HAND_LABELS[hand]"
        />
      </div>
      <span v-if="hand === null" class="unknown" role="img" aria-label="まだ きまっていません"
        >？</span
      >
    </div>
  </figure>
</template>

<style scoped>
.janken-hand-panel {
  /* 見出しの幅（「あいて」「あなた」の 3 文字）・枠の余白と線 */
  --label-width: calc(var(--font-size-body) * 3);
  --frame-extra: calc(var(--space-xs) * 2 + var(--button-border-width) * 2);
  /*
   * 手の絵の大きさ。--janken-hand-size まで。置き場所（container-type: size の親）に収まらなければ縮む。
   * 高さ：枠の余白と線を除いた分。幅：2 つの枠を間隔（--space-l）をあけて並べたときの 1 つ分から、見出し・間隔・枠を除いた分
   */
  --icon-size: min(
    var(--janken-hand-size),
    100cqh - var(--frame-extra),
    (100cqw - var(--space-l)) / 2 - var(--label-width) - var(--space-xs) - var(--frame-extra)
  );

  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin: 0;
}

.label {
  width: var(--label-width);
  color: var(--color-text-sub);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  text-align: right;
}

.frame {
  position: relative;
  padding: var(--space-xs);
  border: var(--button-border-width) solid var(--color-border);
  border-radius: var(--radius-panel);
  background: var(--color-surface);
}

/* まだ答えが決まっていない枠は点線（色だけで区別しない） */
.frame.is-empty {
  border-style: dashed;
  background: var(--color-slot-bg);
}

.icon-box {
  width: var(--icon-size);
  height: var(--icon-size);
}

.icon {
  width: 100%;
  height: 100%;
}

/* 「？」は枠のまん中に重ねる */
.unknown {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--color-text-sub);
  font-size: var(--font-size-question);
  font-weight: var(--font-weight-bold);
  line-height: 1;
}

@media (orientation: portrait), (max-width: 599px) {
  .janken-hand-panel {
    --label-height: calc(var(--font-size-body) * 1.3);
    /* 高さ：見出し・間・枠を除いた分。幅：2 つの枠を並べたときの 1 つ分から枠を除いた分 */
    --icon-size: min(
      var(--janken-hand-size),
      100cqh - var(--label-height) - var(--space-xs) - var(--frame-extra),
      (100cqw - var(--space-l)) / 2 - var(--frame-extra)
    );

    flex-direction: column;
  }

  .label {
    width: auto;
    text-align: center;
  }
}
</style>
