import type { BoxCountLevelRule, BoxPosition, StackHeights } from './types'

/** 絵の上の点（SVG の座標。右が x の正、下が y の正。単位は箱の 1 辺 = 1） */
export interface Point2 {
  readonly x: number
  readonly y: number
}
/** 凸多角形（頂点を順に並べたもの） */
export type Polygon = readonly Point2[]
export type Segment = readonly [Point2, Point2]
/** 箱の見える 3 つの面 */
export interface BoxFaces {
  readonly front: Polygon
  readonly right: Polygon
  readonly top: Polygon
}
export interface VisibilityReport {
  /** すべての箱（描く順） */
  readonly boxes: readonly BoxPosition[]
  /** どの面も見えない箱 */
  readonly hidden: readonly BoxPosition[]
  /** 少しだけ見える箱（見る人によって、数えるかどうかが分かれる） */
  readonly ambiguous: readonly BoxPosition[]
  /** どの列も、いちばん上の面が少しも隠れない */
  readonly topsFullyVisible: boolean
}

/** 奥行きの縮め方（箱の 1 辺を 1 として、奥へ 1 ます進む長さ）と向き（右上へ） */
const DEPTH_RATIO = 0.6
const DEPTH_ANGLE_DEG = 45
const DEPTH_ANGLE_RAD = (DEPTH_ANGLE_DEG * Math.PI) / 180
/** 奥へ 1 ます進んだときの、絵の上での右・上へのずれ */
export const DEPTH_DX = DEPTH_RATIO * Math.cos(DEPTH_ANGLE_RAD)
export const DEPTH_DY = DEPTH_RATIO * Math.sin(DEPTH_ANGLE_RAD)
/** 面が見えるかを、縦横それぞれこの数の点で調べる */
const FACE_SAMPLE_GRID = 5
/** 「見えている」とする、面の見える割合の下限 */
export const MIN_VISIBLE_RATIO = 0.3
/** 絵のまわりの余白（線が切れないように） */
export const FIGURE_PADDING = 0.08
/** 計算の誤差として無視する大きさ */
const EPSILON = 1e-9

/**
 * 立体の点を絵の上の点に写す（斜投影：前の面は正方形のまま、奥行きは右上へ縮めて描く）。
 * 等角投影にしないのは、ずれた位置の箱どうしがぴったり重なり、位置が決まらない絵になるため
 */
export function project(x: number, y: number, z: number): Point2 {
  return { x: x + DEPTH_DX * y, y: -(z + DEPTH_DY * y) }
}

export function boxFaces({ x, y, z }: BoxPosition): BoxFaces {
  return {
    front: [project(x, y, z), project(x + 1, y, z), project(x + 1, y, z + 1), project(x, y, z + 1)],
    right: [
      project(x + 1, y, z),
      project(x + 1, y + 1, z),
      project(x + 1, y + 1, z + 1),
      project(x + 1, y, z + 1),
    ],
    top: [
      project(x, y, z + 1),
      project(x + 1, y, z + 1),
      project(x + 1, y + 1, z + 1),
      project(x, y + 1, z + 1),
    ],
  }
}

/** 箱の絵の外形（6 角形）。ほかの箱を隠す範囲 */
export function boxOutline({ x, y, z }: BoxPosition): Polygon {
  return [
    project(x, y, z),
    project(x + 1, y, z),
    project(x + 1, y + 1, z),
    project(x + 1, y + 1, z + 1),
    project(x, y + 1, z + 1),
    project(x, y, z + 1),
  ]
}

/**
 * 箱の 9 本の辺。となりの箱と同じ辺は同じ向きになるよう、座標の小さい端から始める
 * （点線を重ねて描いても、すき間が埋まらないように）
 */
export function boxEdges({ x, y, z }: BoxPosition): readonly Segment[] {
  return [
    // 前の面
    [project(x, y, z), project(x + 1, y, z)],
    [project(x, y, z + 1), project(x + 1, y, z + 1)],
    [project(x, y, z), project(x, y, z + 1)],
    [project(x + 1, y, z), project(x + 1, y, z + 1)],
    // 上の面の残り
    [project(x, y, z + 1), project(x, y + 1, z + 1)],
    [project(x + 1, y, z + 1), project(x + 1, y + 1, z + 1)],
    [project(x, y + 1, z + 1), project(x + 1, y + 1, z + 1)],
    // 右の面の残り
    [project(x + 1, y, z), project(x + 1, y + 1, z)],
    [project(x + 1, y + 1, z), project(x + 1, y + 1, z + 1)],
  ]
}

/** 奥から手前へ描く順（奥 → 左 → 下）。後に描く箱が、前に描いた箱を隠す */
export function drawOrder(boxes: readonly BoxPosition[]): BoxPosition[] {
  return [...boxes].sort((a, b) => b.y - a.y || a.x - b.x || a.z - b.z)
}

/** 多角形の辺の一覧 */
function edgesOf(polygon: Polygon): Segment[] {
  return polygon.flatMap((start, i) => {
    const end = polygon[(i + 1) % polygon.length]
    return end ? [[start, end] as const] : []
  })
}

/** 2 つの凸多角形が、面積をもって重なるか（触れているだけなら false）。分離軸の方法 */
export function polygonsOverlap(a: Polygon, b: Polygon): boolean {
  for (const [start, end] of [...edgesOf(a), ...edgesOf(b)]) {
    const axis = { x: end.y - start.y, y: start.x - end.x }
    const along = (p: Point2) => p.x * axis.x + p.y * axis.y
    const onA = a.map(along)
    const onB = b.map(along)
    if (Math.max(...onA) <= Math.min(...onB) + EPSILON) return false
    if (Math.max(...onB) <= Math.min(...onA) + EPSILON) return false
  }
  return true
}

/** 点が凸多角形の内側にあるか（辺の上は内側に入れない） */
export function pointInPolygon(p: Point2, polygon: Polygon): boolean {
  let sign = 0
  // 問題を作るときに何万回も呼ぶので、辺の配列を作らずに順に調べる
  for (let i = 0; i < polygon.length; i++) {
    const start = polygon[i]
    const end = polygon[(i + 1) % polygon.length]
    if (!start || !end) continue
    const cross = (end.x - start.x) * (p.y - start.y) - (end.y - start.y) * (p.x - start.x)
    if (Math.abs(cross) <= EPSILON) return false
    if (sign !== 0 && Math.sign(cross) !== sign) return false
    sign = Math.sign(cross)
  }
  return sign !== 0
}

/** 面（平行四辺形）の中に均等に置いた点のうち、どの coverers にも隠れない点の割合 */
export function faceVisibleRatio(face: Polygon, coverers: readonly Polygon[]): number {
  const [origin, across, , up] = face
  if (!origin || !across || !up) return 0
  let visible = 0
  for (let i = 0; i < FACE_SAMPLE_GRID; i++) {
    for (let j = 0; j < FACE_SAMPLE_GRID; j++) {
      const s = (i + 0.5) / FACE_SAMPLE_GRID
      const t = (j + 0.5) / FACE_SAMPLE_GRID
      const point = {
        x: origin.x + (across.x - origin.x) * s + (up.x - origin.x) * t,
        y: origin.y + (across.y - origin.y) * s + (up.y - origin.y) * t,
      }
      if (!coverers.some((coverer) => pointInPolygon(point, coverer))) visible++
    }
  }
  return visible / FACE_SAMPLE_GRID ** 2
}

/** 積み方のすべての箱 */
export function listBoxes(heights: StackHeights): BoxPosition[] {
  return heights.flatMap((row, y) =>
    row.flatMap((height, x) => Array.from({ length: height }, (_, z) => ({ x, y, z }))),
  )
}

/** どの列も、いちばん上の面が、後に描く箱に少しも隠れないか */
export function areTopsFullyVisible(heights: StackHeights): boolean {
  const boxes = drawOrder(listBoxes(heights))
  const outlines = boxes.map(boxOutline)
  return boxes.every((box, i) => {
    if (box.z + 1 !== heights[box.y]?.[box.x]) return true
    const { top } = boxFaces(box)
    return !outlines.slice(i + 1).some((outline) => polygonsOverlap(top, outline))
  })
}

/** どの箱が見えるかを調べる */
export function analyzeVisibility(heights: StackHeights): VisibilityReport {
  const boxes = drawOrder(listBoxes(heights))
  const outlines = boxes.map(boxOutline)
  const hidden: BoxPosition[] = []
  const ambiguous: BoxPosition[] = []

  boxes.forEach((box, i) => {
    // 隠すのは、その箱より後に描く箱だけ
    const coverers = outlines.slice(i + 1)
    const { front, right, top } = boxFaces(box)
    const best = Math.max(...[front, right, top].map((face) => faceVisibleRatio(face, coverers)))
    if (best === 0) hidden.push(box)
    else if (best < MIN_VISIBLE_RATIO) ambiguous.push(box)
  })

  return { boxes, hidden, ambiguous, topsFullyVisible: areTopsFullyVisible(heights) }
}

/** 絵の範囲。レベルの床の広さと高さで決め、積み方によって箱の大きさが変わらないようにする */
export function figureViewBox({ floorWidth, floorDepth, maxHeight }: BoxCountLevelRule) {
  const backRight = project(floorWidth, floorDepth, maxHeight)
  return {
    minX: -FIGURE_PADDING,
    minY: backRight.y - FIGURE_PADDING,
    width: backRight.x + FIGURE_PADDING * 2,
    height: -backRight.y + FIGURE_PADDING * 2,
  }
}

export function floorPolygon({ floorWidth, floorDepth }: BoxCountLevelRule): Polygon {
  return [
    project(0, 0, 0),
    project(floorWidth, 0, 0),
    project(floorWidth, floorDepth, 0),
    project(0, floorDepth, 0),
  ]
}

/** 床のます目の、中の区切りの線 */
export function floorGridLines({ floorWidth, floorDepth }: BoxCountLevelRule): readonly Segment[] {
  const columns = Array.from({ length: floorWidth - 1 }, (_, i): Segment => [
    project(i + 1, 0, 0),
    project(i + 1, floorDepth, 0),
  ])
  const rows = Array.from({ length: floorDepth - 1 }, (_, i): Segment => [
    project(0, i + 1, 0),
    project(floorWidth, i + 1, 0),
  ])
  return [...columns, ...rows]
}
