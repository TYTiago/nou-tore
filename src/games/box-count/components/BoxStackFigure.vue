<script setup lang="ts">
import { computed } from 'vue'
import {
  boxEdges,
  boxFaces,
  drawOrder,
  figureViewBox,
  floorGridLines,
  floorPolygon,
  listBoxes,
  type Polygon,
  type Segment,
} from '../geometry'
import type { BoxCountLevelRule, BoxPosition, StackHeights } from '../types'

/**
 * 積み重なった箱の絵。置き場所（container-type: size の要素）の中に、縦横比を保って最大に描く。
 * 答えになる数は読み上げに出さない
 */
const props = defineProps<{
  heights: StackHeights
  /** 絵の大きさをレベルでそろえるための、床の広さ・高さ */
  rule: BoxCountLevelRule
  hiddenBoxes: readonly BoxPosition[]
  /** かくれていた箱を点線で重ねる */
  showHidden: boolean
}>()

const viewBox = computed(() => figureViewBox(props.rule))
/** 奥の箱から順に塗り、手前の箱で隠す */
const boxes = computed(() => drawOrder(listBoxes(props.heights)).map(boxFaces))
const hiddenEdges = computed(() => (props.showHidden ? props.hiddenBoxes.flatMap(boxEdges) : []))

const pointsOf = (polygon: Polygon) => polygon.map(({ x, y }) => `${x},${y}`).join(' ')
const lineOf = ([start, end]: Segment) => ({ x1: start.x, y1: start.y, x2: end.x, y2: end.y })
</script>

<template>
  <svg
    class="box-stack-figure"
    role="img"
    aria-label="つみかさなった はこ"
    :viewBox="`${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`"
    :style="{ '--figure-units-x': viewBox.width, '--figure-units-y': viewBox.height }"
  >
    <polygon class="floor" :points="pointsOf(floorPolygon(rule))" />
    <line
      v-for="(line, i) in floorGridLines(rule)"
      :key="`floor-${i}`"
      class="floor-line"
      v-bind="lineOf(line)"
    />
    <g v-for="(faces, i) in boxes" :key="`box-${i}`" class="box">
      <polygon class="front" :points="pointsOf(faces.front)" />
      <polygon class="side" :points="pointsOf(faces.right)" />
      <polygon class="top" :points="pointsOf(faces.top)" />
    </g>
    <!-- 白いふちをすべて描いてから点線を描く（となりの箱のふちで点線が消えないように） -->
    <line
      v-for="(edge, i) in hiddenEdges"
      :key="`halo-${i}`"
      class="hidden-halo"
      v-bind="lineOf(edge)"
    />
    <line
      v-for="(edge, i) in hiddenEdges"
      :key="`edge-${i}`"
      class="hidden-edge"
      v-bind="lineOf(edge)"
    />
  </svg>
</template>

<style scoped>
.box-stack-figure {
  display: block;
  width: min(
    100cqw,
    100cqh * var(--figure-units-x) / var(--figure-units-y),
    var(--box-edge-max) * var(--figure-units-x)
  );
  aspect-ratio: var(--figure-units-x) / var(--figure-units-y);
}

/* 線の太さは画面の px で決める（絵が小さくなっても細くならないように） */
.box-stack-figure polygon,
.box-stack-figure line {
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.floor {
  fill: var(--color-box-floor);
}

.floor,
.floor-line {
  stroke: var(--color-box-floor-line);
  stroke-width: var(--box-floor-line-width);
}

.box polygon {
  stroke: var(--color-box-edge);
  stroke-width: var(--box-edge-width);
}

.front {
  fill: var(--color-box-front);
}

.side {
  fill: var(--color-box-side);
}

.top {
  fill: var(--color-box-top);
}

.hidden-halo {
  stroke: var(--color-box-hidden-halo);
  stroke-width: var(--box-hidden-halo-width);
  stroke-linecap: round;
}

.hidden-edge {
  stroke: var(--color-box-hidden-edge);
  stroke-width: var(--box-hidden-edge-width);
  stroke-dasharray: var(--box-hidden-dash);
}
</style>
