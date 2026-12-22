<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { tiltOf } from '../logic'
import type { BalanceQuestion, BalanceSide, BalanceState, PanPlace } from '../types'
import BalancePiece from './BalancePiece.vue'

/** ポインターの操作を受けるリスナー（v-bind で付ける） */
type PointerHandlers = { onPointerdown?: (event: PointerEvent) => void }

/**
 * てんびん（棒・皿・支え）と、皿にのった物・皿の案内。表示だけを行い、状態は書きかえない。
 * 皿・柱・のった物はまっすぐ上下に動かし、棒だけを回す。傾きの分の場所は最初から取ってある。
 */
const props = defineProps<{
  question: BalanceQuestion
  state: BalanceState
  /** あいている皿に「おもいのは ここ」「かるいのは ここ」を出す（物を掴んでいる・選んでいる間） */
  guide: boolean
  /** 今離したら置かれる皿 */
  hoveredPan: BalanceSide | null
  /** ドラッグ中の物（元の皿からは消して見せる） */
  draggingId: string | null
  /** 答えたあと（重いほうに輪を付ける） */
  decided: boolean
  bindPiece: (itemId: string) => PointerHandlers
  bindPan: (side: BalanceSide) => PointerHandlers
}>()

const PANS = [
  { side: 'left', label: 'ひだりの さら', guide: 'かるいのは' },
  { side: 'right', label: 'みぎの さら', guide: 'おもいのは' },
] as const

const boardElement = useTemplateRef<HTMLElement>('boardElement')
const tilt = computed(() => tiltOf(props.question, props.state))

/** 皿ごとの表示（のっている物つき） */
const pans = computed(() =>
  PANS.map((pan) => ({
    ...pan,
    item: props.question.tray.find((item) => item.id === props.state.pans[pan.side]),
  })),
)

/** 案内を出す皿か。のっている物をドラッグしている間は、その皿もあいているとみなす */
function isGuided(side: BalanceSide): boolean {
  const itemId = props.state.pans[side]
  return props.guide && (itemId === null || itemId === props.draggingId)
}

/** 皿の置く場所の、今の位置（傾いている途中でも、見えている位置を返す） */
function panRects(): PanPlace[] {
  return PANS.flatMap(({ side }) => {
    const slot = boardElement.value?.querySelector(`[data-pan="${side}"]`)
    return slot ? [{ side, rect: slot.getBoundingClientRect() }] : []
  })
}

defineExpose({ panRects })
</script>

<template>
  <div ref="boardElement" class="balance-board">
    <div class="scale" :style="{ '--tilt': tilt }">
      <div class="foot" aria-hidden="true"></div>
      <div class="beam" aria-hidden="true"></div>
      <div v-for="pan in pans" :key="pan.side" class="side" :class="`side--${pan.side}`">
        <div
          class="slot"
          :data-pan="pan.side"
          role="group"
          :aria-label="pan.label"
          v-bind="bindPan(pan.side)"
        >
          <p
            v-if="isGuided(pan.side)"
            class="guide"
            :class="{ 'is-hovered': hoveredPan === pan.side }"
          >
            <span>{{ pan.guide }}</span>
            <span>ここ</span>
          </p>
          <BalancePiece
            v-if="pan.item"
            :item="pan.item"
            :state="state.selected === pan.item.id ? 'selected' : 'placed'"
            :marked="decided && pan.item.id === question.heavier.id"
            :class="{ 'is-drag-source': pan.item.id === draggingId }"
            v-bind="bindPiece(pan.item.id)"
          />
        </div>
        <div class="plate" aria-hidden="true"></div>
        <div class="post" aria-hidden="true"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 皿の幅を、この幅から決める */
.balance-board {
  container-type: inline-size;
  align-self: stretch;
}

.scale {
  --pan-width: min((100cqw - var(--balance-pan-gap)) / 2, var(--balance-pan-max-width));
  /* 棒の片側の長さと、棒のはしが上下に動く量 */
  --arm: calc((var(--pan-width) + var(--balance-pan-gap)) / 2);
  --travel: calc(var(--arm) * var(--balance-tilt-ratio));
  --slot-height: calc(
    var(--balance-piece-size) + var(--font-size-balance-name) * var(--balance-name-line-height)
  );

  position: relative;
  width: calc(var(--pan-width) * 2 + var(--balance-pan-gap));
  /* 上がる分・柱の長さ・下がる分で travel の 3 つ分 */
  height: calc(
    var(--slot-height) + var(--travel) * 3 + var(--balance-plate-height) +
      var(--balance-beam-height) + var(--balance-foot-clearance)
  );
  margin-inline: auto;
}

.side {
  position: absolute;
  top: var(--travel);
  width: var(--pan-width);
  transition: transform var(--duration-balance-tilt) ease-in-out;
}

.side--left {
  left: 0;
  transform: translateY(calc(var(--travel) * var(--tilt) * -1));
}

.side--right {
  right: 0;
  transform: translateY(calc(var(--travel) * var(--tilt)));
}

.slot {
  position: relative;
  display: grid;
  place-items: center;
  height: var(--slot-height);
  /* 長く押しても、案内の文字が選択されないようにする */
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* 案内は置く場所いっぱいに重ねる（出ても消えても、まわりは動かない） */
.guide {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: var(--button-border-width) dashed var(--color-primary);
  border-radius: var(--button-radius);
  background: var(--color-card-selected-bg);
  color: var(--color-primary);
  font-size: var(--font-size-balance-guide);
  font-weight: var(--font-weight-bold);
  line-height: 1.25;
  white-space: nowrap;
}

.guide.is-hovered {
  border-width: calc(var(--button-border-width) * 2);
  border-style: solid;
}

/* 皿からドラッグしている間、元の場所には案内だけを見せる */
.is-drag-source {
  visibility: hidden;
}

.plate {
  height: var(--balance-plate-height);
  border-radius: calc(var(--balance-plate-height) / 2);
  background: var(--color-balance-frame);
}

.post {
  width: var(--balance-post-width);
  height: var(--travel);
  margin-inline: auto;
  background: var(--color-balance-frame);
}

.beam {
  position: absolute;
  top: calc(var(--travel) * 2 + var(--slot-height) + var(--balance-plate-height));
  left: calc(50% - var(--arm));
  width: calc(var(--arm) * 2);
  height: var(--balance-beam-height);
  border-radius: calc(var(--balance-beam-height) / 2);
  background: var(--color-balance-frame);
  transform: rotate(calc(var(--balance-tilt-angle) * var(--tilt)));
  transition: transform var(--duration-balance-tilt) ease-in-out;
}

.foot {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: calc(var(--travel) * 2 + var(--balance-foot-clearance) * 2);
  height: calc(var(--travel) + var(--balance-foot-clearance));
  background: var(--color-balance-foot);
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
  transform: translateX(-50%);
}
</style>
