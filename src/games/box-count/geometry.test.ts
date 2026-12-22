import { describe, expect, it } from 'vitest'
import {
  analyzeVisibility,
  boxEdges,
  boxFaces,
  boxOutline,
  DEPTH_DX,
  DEPTH_DY,
  drawOrder,
  faceVisibleRatio,
  FIGURE_PADDING,
  figureViewBox,
  floorGridLines,
  floorPolygon,
  MIN_VISIBLE_RATIO,
  pointInPolygon,
  polygonsOverlap,
  project,
  type Polygon,
} from './geometry'
import { LEVEL_RULES } from './logic'

const square = (x: number, y: number, size = 1): Polygon => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
]

describe('project', () => {
  it('右は x の正、上は y の負、奥は右上へずらして写す', () => {
    expect(project(0, 0, 0)).toEqual({ x: 0, y: -0 })
    expect(project(1, 0, 0)).toEqual({ x: 1, y: -0 })
    expect(project(0, 0, 1)).toEqual({ x: 0, y: -1 })
    expect(project(0, 1, 0)).toEqual({ x: DEPTH_DX, y: -DEPTH_DY })
  })
})

describe('箱の形', () => {
  const box = { x: 1, y: 2, z: 1 }

  it('面は 4 つ、外形は 6 つの頂点、辺は 9 本', () => {
    const faces = boxFaces(box)
    expect([faces.front.length, faces.right.length, faces.top.length]).toEqual([4, 4, 4])
    expect(boxOutline(box)).toHaveLength(6)
    expect(boxEdges(box)).toHaveLength(9)
  })

  it('前の面は 1 × 1 の正方形', () => {
    const { front } = boxFaces({ x: 0, y: 0, z: 0 })
    const xs = front.map((p) => p.x)
    const ys = front.map((p) => p.y)
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1)
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(1)
  })
})

describe('drawOrder', () => {
  it('奥 → 左 → 下の順に並べ、引数を書き換えない', () => {
    const boxes = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 1, z: 0 },
    ]
    const before = structuredClone(boxes)
    expect(drawOrder(boxes)).toEqual([boxes[3], boxes[2], boxes[1], boxes[0]])
    expect(boxes).toEqual(before)
  })
})

describe('polygonsOverlap', () => {
  it.each([
    ['一部が重なる', square(0.5, 0.5), true],
    ['中に入っている', square(0.25, 0.25, 0.5), true],
    ['離れている', square(3, 0), false],
    ['辺だけ触れる', square(1, 0), false],
    ['角だけ触れる', square(1, 1), false],
  ])('%s', (_name, other, expected) => {
    expect(polygonsOverlap(square(0, 0), other)).toBe(expected)
    expect(polygonsOverlap(other, square(0, 0))).toBe(expected)
  })
})

describe('pointInPolygon', () => {
  it('内側だけ true（辺の上は false）。頂点の回る向きによらない', () => {
    for (const polygon of [square(0, 0), [...square(0, 0)].reverse()]) {
      expect(pointInPolygon({ x: 0.5, y: 0.5 }, polygon)).toBe(true)
      expect(pointInPolygon({ x: 1, y: 0.5 }, polygon)).toBe(false)
      expect(pointInPolygon({ x: 2, y: 0.5 }, polygon)).toBe(false)
    }
  })
})

describe('faceVisibleRatio', () => {
  it('隠すものなし → 1、すべて隠れる → 0、一部 → その間', () => {
    const face = square(0, 0)
    expect(faceVisibleRatio(face, [])).toBe(1)
    expect(faceVisibleRatio(face, [square(-1, -1, 3)])).toBe(0)
    expect(faceVisibleRatio(face, [square(0.6, -1, 3)])).toBeCloseTo(0.6)
  })
})

describe('analyzeVisibility', () => {
  it('箱 1 こはかくれず、上の面が見える', () => {
    const report = analyzeVisibility([[1]])
    expect(report.boxes).toEqual([{ x: 0, y: 0, z: 0 }])
    expect(report.hidden).toEqual([])
    expect(report.ambiguous).toEqual([])
    expect(report.topsFullyVisible).toBe(true)
  })

  it('上・前・右を箱にふさがれた箱だけがかくれる', () => {
    const report = analyzeVisibility([
      [1, 0],
      [2, 1],
    ])
    expect(report.hidden).toEqual([{ x: 0, y: 1, z: 0 }])
    expect(report.topsFullyVisible).toBe(true)
  })

  it('手前や右の列のほうが高いと、上の面が見えない列がある', () => {
    expect(analyzeVisibility([[2], [1]]).topsFullyVisible).toBe(false)
    expect(analyzeVisibility([[1, 2]]).topsFullyVisible).toBe(false)
  })

  it('少しだけ見える箱を見つける', () => {
    // どの面がどれだけ見えるかは積み方で決まる。すべての積み方で、分け方が割合と合うことを確かめる
    let found = 0
    for (let n = 0; n < 3 ** 6; n++) {
      const cell = (i: number) => Math.floor(n / 3 ** i) % 3
      const heights = [
        [cell(0), cell(1), cell(2)],
        [cell(3), cell(4), cell(5)],
      ]
      const { boxes, hidden, ambiguous } = analyzeVisibility(heights)
      boxes.forEach((box, i) => {
        const coverers = boxes.slice(i + 1).map(boxOutline)
        const { front, right, top } = boxFaces(box)
        const best = Math.max(...[front, right, top].map((f) => faceVisibleRatio(f, coverers)))
        expect(hidden.includes(box)).toBe(best === 0)
        expect(ambiguous.includes(box)).toBe(best > 0 && best < MIN_VISIBLE_RATIO)
        if (ambiguous.includes(box)) found++
      })
    }
    expect(found).toBeGreaterThan(0)
  })
})

describe('figureViewBox・床', () => {
  it.each([
    ['easy', 3.85, 2.85],
    ['normal', 4.27, 3.27],
    ['hard', 5.27, 4.27],
  ] as const)('%s：床と高さの上限が入る大きさ', (level, width, height) => {
    const box = figureViewBox(LEVEL_RULES[level])
    expect(box.width - FIGURE_PADDING * 2).toBeCloseTo(width, 1)
    expect(box.height - FIGURE_PADDING * 2).toBeCloseTo(height, 1)
  })

  it('床は平行四辺形で、ます目の線は中の区切りの数だけある', () => {
    expect(floorPolygon(LEVEL_RULES.hard)).toHaveLength(4)
    // よこ 4 ます → 3 本、おく 3 ます → 2 本
    expect(floorGridLines(LEVEL_RULES.hard)).toHaveLength(5)
  })
})
