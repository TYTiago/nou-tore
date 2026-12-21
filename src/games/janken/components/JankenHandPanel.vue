<script setup lang="ts">
import { HAND_LABELS } from '../constants'
import type { Hand } from '../types'
import JankenHandIcon from './JankenHandIcon.vue'

/**
 * 「あいて」「あなた」の枠。見出し（左）・手の絵・手の名前（右）を横 1 行に並べる（例：あいて ［✊ グー］）。
 * 横に並べるのは、縦の高さを手の絵に使い、できるだけ大きく見せるため。手がまだないときは「？」
 * 縦向きでは、見出しを上に、枠の中を絵（上）・名前（下）に並べる。
 * せまい画面では、2 つの枠が縦に並ぶので、見出しを上に、枠の中を絵・名前の横 1 行にする。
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
      <!-- 手がないときも絵と名前の場所を取っておき、答えが決まっても枠の大きさが変わらないようにする -->
      <div class="icon-box">
        <JankenHandIcon v-if="hand" :hand="hand" class="icon" />
      </div>
      <p class="name" :class="{ 'is-hidden': hand === null }">
        {{ hand ? HAND_LABELS[hand] : '　' }}
      </p>
      <span v-if="hand === null" class="unknown" role="img" aria-label="まだ きまっていません"
        >？</span
      >
    </div>
  </figure>
</template>

<style scoped>
.janken-hand-panel {
  /* 見出しの幅（「あいて」「あなた」の 3 文字）・名前の幅（「チョキ」の 3 文字）・枠の余白と線 */
  --label-width: calc(var(--font-size-body) * 3);
  --name-width: calc(var(--font-size-hand-name) * 3);
  --frame-extra: calc(var(--space-xs) * 2 + var(--button-border-width) * 2);
  /*
   * 手の絵の大きさ。--janken-hand-size まで。置き場所（container-type: size の親）に収まらなければ縮む。
   * 高さ：枠の余白と線を除いた分。幅：2 つの枠を間隔（--space-l）をあけて並べたときの 1 つ分から、見出し・名前・間隔・枠を除いた分
   */
  --icon-size: min(
    var(--janken-hand-size),
    100cqh - var(--frame-extra),
    (100cqw - var(--space-l)) / 2 - var(--label-width) - var(--name-width) - var(--space-xs) * 2 -
      var(--frame-extra)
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
  display: flex;
  align-items: center;
  gap: var(--space-xs);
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

.name {
  width: var(--name-width);
  font-size: var(--font-size-hand-name);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
  text-align: center;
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

.is-hidden {
  visibility: hidden;
}

@media (orientation: portrait) {
  .janken-hand-panel {
    --label-height: calc(var(--font-size-body) * 1.3);
    --name-height: calc(var(--font-size-hand-name) * 1.2);
    /* 高さ：見出し・名前・間・枠を除いた分。幅：2 つの枠を並べたときの 1 つ分から枠を除いた分 */
    --icon-size: min(
      var(--janken-hand-size),
      100cqh - var(--label-height) - var(--name-height) - var(--space-xs) * 2 - var(--frame-extra),
      (100cqw - var(--space-l)) / 2 - var(--frame-extra)
    );

    flex-direction: column;
  }

  .label {
    width: auto;
    text-align: center;
  }

  .frame {
    flex-direction: column;
  }
}

@media (max-width: 599px) {
  .janken-hand-panel {
    --label-height: calc(var(--font-size-body) * 1.3);
    /* 幅：名前・間・枠を除いた分。高さ：縦に並ぶ 2 つの枠の 1 つ分から、見出し・間・枠を除いた分 */
    --icon-size: min(
      var(--janken-hand-size),
      100cqw - var(--name-width) - var(--space-xs) - var(--frame-extra),
      (100cqh - var(--label-height) * 2 - var(--space-xs) * 2 - var(--space-l)) / 2 -
        var(--frame-extra)
    );

    align-items: flex-start;
  }

  .label {
    text-align: left;
  }

  .frame {
    flex-direction: row;
  }
}
</style>
