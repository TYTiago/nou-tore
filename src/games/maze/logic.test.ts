import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import {
  BOARD_MARGIN_LEFT,
  BOARD_MARGIN_RIGHT,
  BOARD_MARGIN_Y,
  CORNER_TOLERANCE,
  FRUIT_SIZE,
  GOAL_REACH,
  MAZE_SIZES,
  SHOP_FRUIT_OFFSET_X,
  SHOP_LABEL_OFFSET_X,
  SHOP_LABEL_OFFSET_Y,
  SHOP_OFFSET_X,
  SHOP_OFFSET_Y,
  SHOP_SIZE,
  VERTICAL_MARGIN_BOTTOM,
  VERTICAL_MARGIN_TOP,
  VERTICAL_MARGIN_X,
} from './constants'
import { FRUITS } from './data'
import {
  boardBox,
  boardLayout,
  canMove,
  cellCenter,
  findPath,
  fromDisplayPosition,
  fruitSequence,
  generateMaze,
  generateQuestions,
  isAtGoal,
  mazeKey,
  moveAlongPath,
  shopFruitPosition,
  snapToCell,
  stepToCell,
  toDisplayPosition,
  toDisplaySegment,
  toMazeLevel,
  toMazePoint,
  trailPoints,
  wallSegments,
} from './logic'
import type { BoardBox, Cell, Direction, Maze, MazeLevelId, MazePosition, OpenSides } from './types'

const LEVELS: readonly MazeLevelId[] = ['beginner', 'intermediate']
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right']

const CLOSED: OpenSides = { up: false, down: false, left: false, right: false }

/**
 * テスト用の固定のめいろ（横 3 × 縦 2）を、通路の一覧から作る。
 *
 *   (0,0) ─ (1,0) ─ (2,0)
 *                     │
 *   (0,1) ─ (1,1) ─ (2,1)
 *
 * スタート (0,0)・ゴール (0,1)。(1,0) と (1,1)、(0,0) と (0,1) の間は壁。
 */
function buildMaze(
  cols: number,
  rows: number,
  passages: readonly [Cell, Cell][],
  start: Cell,
  goal: Cell,
): Maze {
  const openings: Record<Direction, boolean>[] = Array.from({ length: cols * rows }, () => ({
    ...CLOSED,
  }))
  for (const [a, b] of passages) {
    const from = openings[a.row * cols + a.col]
    const to = openings[b.row * cols + b.col]
    if (!from || !to) throw new Error('範囲外のマス')
    if (b.col === a.col + 1) {
      from.right = true
      to.left = true
    } else if (b.row === a.row + 1) {
      from.down = true
      to.up = true
    } else {
      throw new Error('右か下の隣どうしで指定する')
    }
  }
  return { cols, rows, openings, start, goal }
}

const c = (col: number, row: number): Cell => ({ col, row })
const p = (x: number, y: number): MazePosition => ({ x, y })

const FIXED = buildMaze(
  3,
  2,
  [
    [c(0, 0), c(1, 0)],
    [c(1, 0), c(2, 0)],
    [c(2, 0), c(2, 1)],
    [c(1, 1), c(2, 1)],
    [c(0, 1), c(1, 1)],
  ],
  c(0, 0),
  c(0, 1),
)

/** 位置が、マスの中心か、通じている隣どうしのマスの中心を結ぶ線の上にあるか */
function isOnCorridor(maze: Maze, position: MazePosition): boolean {
  const { x, y } = position
  const xInt = Number.isInteger(x)
  const yInt = Number.isInteger(y)
  if (xInt && yInt) return x >= 0 && x < maze.cols && y >= 0 && y < maze.rows
  if (yInt) return canMove(maze, c(Math.floor(x), y), 'right')
  if (xInt) return canMove(maze, c(x, Math.floor(y)), 'down')
  return false
}

function countPassages(maze: Maze): number {
  let count = 0
  for (let row = 0; row < maze.rows; row++) {
    for (let col = 0; col < maze.cols; col++) {
      if (canMove(maze, c(col, row), 'right')) count++
      if (canMove(maze, c(col, row), 'down')) count++
    }
  }
  return count
}

function reachableCount(maze: Maze): number {
  const seen = new Set<string>()
  const queue: Cell[] = [maze.start]
  seen.add(`${maze.start.col},${maze.start.row}`)
  const step: Record<Direction, [number, number]> = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
  }
  for (let cell = queue.shift(); cell; cell = queue.shift()) {
    for (const direction of DIRECTIONS) {
      if (!canMove(maze, cell, direction)) continue
      const [dx, dy] = step[direction]
      const next = c(cell.col + dx, cell.row + dy)
      const key = `${next.col},${next.row}`
      if (!seen.has(key)) {
        seen.add(key)
        queue.push(next)
      }
    }
  }
  return seen.size
}

function distance(a: MazePosition, b: MazePosition): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

describe('toMazeLevel', () => {
  it('正しいレベルの ID はそのまま', () => {
    expect(toMazeLevel('beginner')).toBe('beginner')
    expect(toMazeLevel('intermediate')).toBe('intermediate')
  })

  it('不正な値・null は初級', () => {
    expect(toMazeLevel('advanced')).toBe('beginner')
    expect(toMazeLevel('')).toBe('beginner')
    expect(toMazeLevel(null)).toBe('beginner')
  })
})

describe('generateMaze', () => {
  for (const level of LEVELS) {
    const { cols, rows, minPathCells } = MAZE_SIZES[level]

    it(`${level}：大きさどおりで、すべてのマスにつながり、輪がない`, () => {
      for (const seed of SEEDS) {
        const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
        expect(maze.cols).toBe(cols)
        expect(maze.rows).toBe(rows)
        expect(maze.openings).toHaveLength(cols * rows)
        expect(reachableCount(maze)).toBe(cols * rows)
        // すべてつながっていて、通路の数がマスの数 − 1 なら輪はない
        expect(countPassages(maze)).toBe(cols * rows - 1)
      }
    })

    it(`${level}：隣どうしの壁の情報が食い違わず、外周に開いた所がない`, () => {
      const problems: string[] = []
      for (const seed of SEEDS) {
        const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const here = maze.openings[row * cols + col]
            const right = maze.openings[row * cols + col + 1]
            const below = maze.openings[(row + 1) * cols + col]
            const at = `seed=${seed} (${col},${row})`
            if (col < cols - 1 && here?.right !== right?.left) problems.push(`${at} 右と左`)
            if (row < rows - 1 && here?.down !== below?.up) problems.push(`${at} 下と上`)
            if (col === 0 && here?.left) problems.push(`${at} 左の外周`)
            if (col === cols - 1 && here?.right) problems.push(`${at} 右の外周`)
            if (row === 0 && here?.up) problems.push(`${at} 上の外周`)
            if (row === rows - 1 && here?.down) problems.push(`${at} 下の外周`)
          }
        }
      }
      expect(problems).toEqual([])
    })

    it(`${level}：スタートは左端・ゴールは右端で、道のりが ${minPathCells} マス以上`, () => {
      for (const seed of SEEDS) {
        const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
        expect(maze.start.col).toBe(0)
        expect(maze.goal.col).toBe(cols - 1)
        expect(maze.start.row).toBeGreaterThanOrEqual(0)
        expect(maze.start.row).toBeLessThan(rows)
        expect(maze.goal.row).toBeGreaterThanOrEqual(0)
        expect(maze.goal.row).toBeLessThan(rows)
        expect(findPath(maze, maze.start, maze.goal).length).toBeGreaterThanOrEqual(minPathCells)
      }
    })
  }

  it('スタート・ゴールの段は毎回変わる（いろいろな段が出る）', () => {
    const { cols, rows, minPathCells } = MAZE_SIZES.intermediate
    const startRows = new Set<number>()
    const goalRows = new Set<number>()
    for (const seed of SEEDS) {
      const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
      startRows.add(maze.start.row)
      goalRows.add(maze.goal.row)
    }
    expect(startRows.size).toBe(rows)
    expect(goalRows.size).toBe(rows)
  })

  it('同じシードなら同じめいろ', () => {
    const a = generateMaze(6, 4, 10, createSeededRandom(42))
    const b = generateMaze(6, 4, 10, createSeededRandom(42))
    expect(mazeKey(a)).toBe(mazeKey(b))
  })

  it('道のりの下限に届かないときは、作った中で最も長いものを返す', () => {
    // 横 2 × 縦 1 では道のりは必ず 2 マス
    const maze = generateMaze(2, 1, 99, createSeededRandom(1))
    expect(findPath(maze, maze.start, maze.goal)).toHaveLength(2)
  })

  it('大きさが正しくなければ RangeError', () => {
    expect(() => generateMaze(1, 3, 1)).toThrow(RangeError)
    expect(() => generateMaze(4, 0, 1)).toThrow(RangeError)
    expect(() => generateMaze(4.5, 3, 1)).toThrow(RangeError)
  })
})

describe('canMove', () => {
  it('通路の方向だけ進める', () => {
    expect(canMove(FIXED, c(0, 0), 'right')).toBe(true)
    expect(canMove(FIXED, c(0, 0), 'down')).toBe(false)
    expect(canMove(FIXED, c(2, 0), 'down')).toBe(true)
    expect(canMove(FIXED, c(2, 1), 'up')).toBe(true)
  })

  it('めいろの外へは進めない', () => {
    expect(canMove(FIXED, c(0, 0), 'left')).toBe(false)
    expect(canMove(FIXED, c(0, 0), 'up')).toBe(false)
    expect(canMove(FIXED, c(5, 5), 'left')).toBe(false)
  })
})

describe('findPath', () => {
  it('両端を含み、隣どうしが通じている', () => {
    expect(findPath(FIXED, c(0, 0), c(0, 1))).toEqual([
      c(0, 0),
      c(1, 0),
      c(2, 0),
      c(2, 1),
      c(1, 1),
      c(0, 1),
    ])
  })

  it('同じマスなら 1 マスだけ', () => {
    expect(findPath(FIXED, c(1, 0), c(1, 0))).toEqual([c(1, 0)])
  })
})

describe('mazeKey', () => {
  it('形が違えば違う文字列になる', () => {
    const other = { ...FIXED, goal: c(2, 1) }
    expect(mazeKey(FIXED)).not.toBe(mazeKey(other))
    expect(mazeKey(FIXED)).toBe(mazeKey({ ...FIXED }))
  })
})

describe('fruitSequence', () => {
  it('くだものの数以下なら重複しない', () => {
    for (const seed of SEEDS) {
      const fruits = fruitSequence(FRUITS.length, createSeededRandom(seed))
      expect(new Set(fruits.map((f) => f.id)).size).toBe(FRUITS.length)
    }
  })

  it('くだものの数を超えても、同じくだものが続かない', () => {
    for (const seed of SEEDS) {
      const fruits = fruitSequence(FRUITS.length * 2 + 5, createSeededRandom(seed))
      expect(fruits).toHaveLength(FRUITS.length * 2 + 5)
      for (let i = 1; i < fruits.length; i++) expect(fruits[i]?.id).not.toBe(fruits[i - 1]?.id)
    }
  })

  it('同じシードなら同じ並び', () => {
    expect(fruitSequence(5, createSeededRandom(7))).toEqual(fruitSequence(5, createSeededRandom(7)))
  })

  it('0 なら空', () => {
    expect(fruitSequence(0)).toEqual([])
  })
})

describe('generateQuestions', () => {
  for (const level of LEVELS) {
    it(`${level}：指定数で、レベルの大きさどおり、続く 2 問が同じめいろでない`, () => {
      for (const seed of SEEDS.slice(0, 50)) {
        const questions = generateQuestions(level, 10, createSeededRandom(seed))
        expect(questions).toHaveLength(10)
        for (const question of questions) {
          expect(question.maze.cols).toBe(MAZE_SIZES[level].cols)
          expect(question.maze.rows).toBe(MAZE_SIZES[level].rows)
        }
        for (let i = 1; i < questions.length; i++) {
          expect(mazeKey(questions[i]?.maze ?? FIXED)).not.toBe(
            mazeKey(questions[i - 1]?.maze ?? FIXED),
          )
          expect(questions[i]?.fruit.id).not.toBe(questions[i - 1]?.fruit.id)
        }
      }
    })
  }

  it('1 問だけでも作れる', () => {
    expect(generateQuestions('beginner', 1, createSeededRandom(1))).toHaveLength(1)
  })

  it('0・負・小数は RangeError', () => {
    expect(() => generateQuestions('beginner', 0)).toThrow(RangeError)
    expect(() => generateQuestions('beginner', -1)).toThrow(RangeError)
    expect(() => generateQuestions('beginner', 2.5)).toThrow(RangeError)
  })
})

describe('moveAlongPath', () => {
  it('通路に沿って指のほうへ進む', () => {
    expect(moveAlongPath(FIXED, p(0, 0), p(0.6, 0))).toEqual(p(0.6, 0))
    expect(moveAlongPath(FIXED, p(0, 0), p(1.5, 0.2))).toEqual(p(1.5, 0))
  })

  it('壁の向こうの指では、壁の手前で止まる', () => {
    // (0,0) の下は壁。真下に指を動かしても動かない
    expect(moveAlongPath(FIXED, p(0, 0), p(0, 1))).toEqual(p(0, 0))
    // (1,0) から (1,1) へは壁があるので、(1,0) にとどまる
    expect(moveAlongPath(FIXED, p(1, 0), p(1, 1))).toEqual(p(1, 0))
  })

  it('角を曲がる', () => {
    // (2,0) で下へ曲がる
    expect(moveAlongPath(FIXED, p(1, 0), p(2, 0.5))).toEqual(p(2, 0.5))
    expect(moveAlongPath(FIXED, p(1.5, 0), p(2.1, 1))).toEqual(p(2, 1))
  })

  it('遠くの指（速い動き）でも、通路をたどって進む', () => {
    // スタートからゴールの少し先まで一気に指を動かしても、壁をこえずに (2,1) 経由で進む
    expect(moveAlongPath(FIXED, p(0, 0), p(2, 1))).toEqual(p(2, 1))
    expect(moveAlongPath(FIXED, p(2, 1), p(0, 1))).toEqual(p(0, 1))
  })

  it('角の内側を通っても（角を切っても）曲がれる', () => {
    // (1.8, 0) から、角 (2,0) の内側を通って下の通路のほうへ指を動かす
    const next = moveAlongPath(FIXED, p(1.8, 0), p(1.8, 1.2))
    expect(isOnCorridor(FIXED, next)).toBe(true)
    expect(next.y).toBeCloseTo(1)
    expect(next.x).toBeCloseTo(1.8)
  })

  it(`角から ${CORNER_TOLERANCE} マスより離れていれば、角の先へは乗り移らない`, () => {
    expect(moveAlongPath(FIXED, p(1.5, 0), p(1.5, 1.2))).toEqual(p(1.5, 0))
  })

  it('ゴールに着いたら、その先へは進まない', () => {
    // 横 3 × 縦 1 の一本道で、ゴールが真ん中
    const line = buildMaze(
      3,
      1,
      [
        [c(0, 0), c(1, 0)],
        [c(1, 0), c(2, 0)],
      ],
      c(0, 0),
      c(1, 0),
    )
    expect(moveAlongPath(line, p(0, 0), p(2, 0))).toEqual(p(1, 0))
    // 角の乗り移りでも、ゴールを越えない
    expect(moveAlongPath(line, p(0.8, 0), p(2, 0))).toEqual(p(1, 0))
  })

  it('通路の線の上にない位置からは動かない', () => {
    // (0,0) と (0,1) の間は壁
    expect(moveAlongPath(FIXED, p(0, 0.5), p(0, 1))).toEqual(p(0, 0.5))
    expect(moveAlongPath(FIXED, p(0.5, 0.5), p(2, 1))).toEqual(p(0.5, 0.5))
  })

  it('来た道を戻る', () => {
    expect(moveAlongPath(FIXED, p(2, 0.5), p(1, 0))).toEqual(p(1, 0))
  })

  it('めいろの外の指では、めいろの端で止まる', () => {
    expect(moveAlongPath(FIXED, p(1, 0), p(-3, 0))).toEqual(p(0, 0))
    expect(moveAlongPath(FIXED, p(1, 0), p(1, -3))).toEqual(p(1, 0))
  })

  it('どんな指の位置でも、結果は必ず通路の線の上（壁を通り抜けない）', () => {
    const { cols, rows, minPathCells } = MAZE_SIZES.intermediate
    for (const seed of SEEDS.slice(0, 50)) {
      const random = createSeededRandom(seed)
      const maze = generateMaze(cols, rows, minPathCells, random)
      let position = cellCenter(maze.start)
      for (let i = 0; i < 100; i++) {
        const target = p(random() * (cols + 2) - 1.5, random() * (rows + 2) - 1.5)
        const next = moveAlongPath(maze, position, target)
        expect(isOnCorridor(maze, next)).toBe(true)
        // 指に近づくことはあっても、遠ざかることはない
        expect(distance(next, target)).toBeLessThanOrEqual(distance(position, target) + 1e-9)
        position = next
      }
    }
  })

  it('引数を書き換えない', () => {
    const from = Object.freeze(p(0, 0))
    const target = Object.freeze(p(2, 1))
    expect(() => moveAlongPath(FIXED, from, target)).not.toThrow()
  })
})

describe('stepToCell', () => {
  it('隣で壁がなければ、そのマスの中心へ進む', () => {
    expect(stepToCell(FIXED, p(0, 0), c(1, 0))).toEqual(p(1, 0))
    expect(stepToCell(FIXED, p(2, 0), c(2, 1))).toEqual(p(2, 1))
    expect(stepToCell(FIXED, p(1, 0), c(0, 0))).toEqual(p(0, 0))
  })

  it('壁がある・斜め・離れたマス・自分のマスは null', () => {
    expect(stepToCell(FIXED, p(0, 0), c(0, 1))).toBeNull()
    expect(stepToCell(FIXED, p(0, 0), c(1, 1))).toBeNull()
    expect(stepToCell(FIXED, p(0, 0), c(2, 0))).toBeNull()
    expect(stepToCell(FIXED, p(0, 0), c(0, 0))).toBeNull()
  })

  it('線の途中にいるときは null', () => {
    expect(stepToCell(FIXED, p(0.5, 0), c(1, 0))).toBeNull()
  })
})

describe('snapToCell', () => {
  it('線の上では近いほうのマスの中心に合わせる', () => {
    expect(snapToCell(FIXED, p(0.4, 0))).toEqual(p(0, 0))
    expect(snapToCell(FIXED, p(0.6, 0))).toEqual(p(1, 0))
    expect(snapToCell(FIXED, p(2, 0.7))).toEqual(p(2, 1))
  })

  it('マスの中心ならそのまま', () => {
    expect(snapToCell(FIXED, p(2, 0))).toEqual(p(2, 0))
  })

  it('線のちょうど真ん中では、左（上）のマスに合わせる', () => {
    expect(snapToCell(FIXED, p(0.5, 0))).toEqual(p(0, 0))
    expect(snapToCell(FIXED, p(2, 0.5))).toEqual(p(2, 0))
  })
})

describe('isAtGoal', () => {
  it(`ゴールの中心から ${GOAL_REACH} マス以内ならゴール`, () => {
    expect(isAtGoal(FIXED, p(0, 1))).toBe(true)
    expect(isAtGoal(FIXED, p(GOAL_REACH, 1))).toBe(true)
    expect(isAtGoal(FIXED, p(GOAL_REACH + 0.01, 1))).toBe(false)
    expect(isAtGoal(FIXED, p(0, 0))).toBe(false)
  })
})

describe('trailPoints', () => {
  it('スタートでは 1 点', () => {
    expect(trailPoints(FIXED, p(0, 0))).toEqual([p(0, 0)])
  })

  it('進むと長くなり、線の途中の位置で終わる', () => {
    expect(trailPoints(FIXED, p(1, 0))).toEqual([p(0, 0), p(1, 0)])
    expect(trailPoints(FIXED, p(2, 0.5))).toEqual([p(0, 0), p(1, 0), p(2, 0), p(2, 0.5)])
  })

  it('生成しためいろのいろいろな位置で、スタートから今の位置までの通じた道になる', () => {
    const { cols, rows, minPathCells } = MAZE_SIZES.intermediate
    const problems: string[] = []
    for (const seed of SEEDS.slice(0, 30)) {
      const random = createSeededRandom(seed)
      const maze = generateMaze(cols, rows, minPathCells, random)
      let position = cellCenter(maze.start)
      for (let i = 0; i < 30; i++) {
        position = moveAlongPath(maze, position, p(random() * cols - 0.5, random() * rows - 0.5))
        const points = trailPoints(maze, position)
        const first = points[0]
        const last = points.at(-1)
        if (!first || first.x !== maze.start.col || first.y !== maze.start.row) {
          problems.push(`seed=${seed} スタートから始まらない`)
        }
        if (!last || distance(last, position) > 1e-9)
          problems.push(`seed=${seed} 今の位置で終わらない`)
        for (let k = 1; k < points.length; k++) {
          const a = points[k - 1]
          const b = points[k]
          if (!a || !b) continue
          // 隣どうしの点は 1 マス以内で、通じている線の上にある
          const midpoint = p((a.x + b.x) / 2, (a.y + b.y) / 2)
          if (distance(a, b) > 1 + 1e-9 || !isOnCorridor(maze, midpoint)) {
            problems.push(`seed=${seed} 点 ${k} がつながっていない`)
          }
        }
      }
    }
    expect(problems).toEqual([])
  })

  it('戻ると短くなる', () => {
    const forward = trailPoints(FIXED, p(2, 1))
    const back = trailPoints(FIXED, p(1.5, 0))
    expect(back.length).toBeLessThan(forward.length)
    expect(back).toEqual([p(0, 0), p(1, 0), p(1.5, 0)])
  })
})

describe('wallSegments', () => {
  const walls = wallSegments(FIXED)
  const hasWall = (x1: number, y1: number, x2: number, y2: number) =>
    walls.some(
      (w) =>
        (w.x1 === x1 && w.y1 === y1 && w.x2 === x2 && w.y2 === y2) ||
        (w.x1 === x2 && w.y1 === y2 && w.x2 === x1 && w.y2 === y1),
    )

  it('スタートの左の外枠は開いている', () => {
    expect(hasWall(-0.5, -0.5, -0.5, 0.5)).toBe(false)
    expect(hasWall(-0.5, 0.5, -0.5, 1.5)).toBe(true)
  })

  it('壁のある所には線があり、通路には線がない', () => {
    // (0,0) と (0,1) の間（壁）
    expect(hasWall(-0.5, 0.5, 0.5, 0.5)).toBe(true)
    // (0,0) と (1,0) の間（通路）
    expect(hasWall(0.5, -0.5, 0.5, 0.5)).toBe(false)
    // (2,0) と (2,1) の間（通路）
    expect(hasWall(1.5, 0.5, 2.5, 0.5)).toBe(false)
  })

  it('生成しためいろでは、内側の壁は通れない所にだけある', () => {
    const problems: string[] = []
    for (const seed of SEEDS.slice(0, 50)) {
      const maze = generateMaze(6, 4, 10, createSeededRandom(seed))
      const list = wallSegments(maze)
      const has = (x1: number, y1: number, x2: number, y2: number) =>
        list.some((w) => w.x1 === x1 && w.y1 === y1 && w.x2 === x2 && w.y2 === y2)
      for (let row = 0; row < maze.rows; row++) {
        for (let col = 0; col < maze.cols; col++) {
          const cell = c(col, row)
          if (
            col > 0 &&
            has(col - 0.5, row - 0.5, col - 0.5, row + 0.5) === canMove(maze, cell, 'left')
          ) {
            problems.push(`seed=${seed} (${col},${row}) の左`)
          }
          if (
            row > 0 &&
            has(col - 0.5, row - 0.5, col + 0.5, row - 0.5) === canMove(maze, cell, 'up')
          ) {
            problems.push(`seed=${seed} (${col},${row}) の上`)
          }
        }
      }
    }
    expect(problems).toEqual([])
  })

  it('生成しためいろでは、スタートの左・ゴールの右だけ外枠が開いている', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const maze = generateMaze(6, 4, 10, createSeededRandom(seed))
      const list = wallSegments(maze)
      const has = (x1: number, y1: number, x2: number, y2: number) =>
        list.some((w) => w.x1 === x1 && w.y1 === y1 && w.x2 === x2 && w.y2 === y2)
      for (let row = 0; row < maze.rows; row++) {
        expect(has(-0.5, row - 0.5, -0.5, row + 0.5)).toBe(row !== maze.start.row)
        expect(has(maze.cols - 0.5, row - 0.5, maze.cols - 0.5, row + 0.5)).toBe(
          row !== maze.goal.row,
        )
      }
    }
  })
})

describe('boardBox・toMazePoint', () => {
  const box = boardBox(FIXED)

  it('盤面の枠は、めいろと左右上下の余白を含む', () => {
    expect(box.x).toBeCloseTo(-0.5 - BOARD_MARGIN_LEFT)
    expect(box.y).toBeCloseTo(-0.5 - BOARD_MARGIN_Y)
    expect(box.width).toBeCloseTo(BOARD_MARGIN_LEFT + 3 + BOARD_MARGIN_RIGHT)
    expect(box.height).toBeCloseTo(2 + BOARD_MARGIN_Y * 2)
  })

  it('画面の位置をめいろの座標に直す', () => {
    const unit = 100
    const rect = { left: 10, top: 20, width: box.width * unit, height: box.height * unit }
    // 盤面の左上 → 枠の左上
    const topLeft = toMazePoint({ x: 10, y: 20 }, rect, FIXED)
    expect(topLeft.x).toBeCloseTo(box.x)
    expect(topLeft.y).toBeCloseTo(box.y)
    // マス (1,1) の中心
    const center = toMazePoint(
      { x: 10 + (1 - box.x) * unit, y: 20 + (1 - box.y) * unit },
      rect,
      FIXED,
    )
    expect(center.x).toBeCloseTo(1)
    expect(center.y).toBeCloseTo(1)
  })

  it('幅が 0 の枠では、スタートの中心を返す', () => {
    expect(toMazePoint({ x: 5, y: 5 }, { left: 0, top: 0, width: 0, height: 0 }, FIXED)).toEqual(
      cellCenter(FIXED.start),
    )
  })
})

describe('shopFruitPosition', () => {
  it('ゴールの右の出口の上で、おみせの入口の高さ', () => {
    const maze = generateMaze(4, 3, 6, createSeededRandom(3))
    expect(shopFruitPosition(maze)).toEqual({
      x: maze.goal.col + SHOP_FRUIT_OFFSET_X,
      y: maze.goal.row + SHOP_OFFSET_Y,
    })
    expect(shopFruitPosition(maze).x).toBeGreaterThan(maze.cols - 1)
  })
})

describe('toDisplayPosition・fromDisplayPosition', () => {
  const position = { x: 2.25, y: 0.5 }

  it('horizontal ではそのまま', () => {
    expect(toDisplayPosition(position, 'horizontal')).toEqual(position)
    expect(fromDisplayPosition(position, 'horizontal')).toEqual(position)
  })

  it('vertical では x と y を入れかえる', () => {
    expect(toDisplayPosition(position, 'vertical')).toEqual({ x: 0.5, y: 2.25 })
    expect(fromDisplayPosition(position, 'vertical')).toEqual({ x: 0.5, y: 2.25 })
  })

  it('表示の座標にしてから戻すと、元に戻る', () => {
    for (const orientation of ['horizontal', 'vertical'] as const) {
      expect(fromDisplayPosition(toDisplayPosition(position, orientation), orientation)).toEqual(
        position,
      )
    }
  })

  it('壁の線は両端を入れかえる', () => {
    const segment = { x1: -0.5, y1: 0.5, x2: 0.5, y2: 0.5 }
    expect(toDisplaySegment(segment, 'horizontal')).toEqual(segment)
    expect(toDisplaySegment(segment, 'vertical')).toEqual({ x1: 0.5, y1: -0.5, x2: 0.5, y2: 0.5 })
  })
})

/** 点が枠の中にあるか */
function inside(box: BoardBox, point: MazePosition): boolean {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  )
}

describe('boardLayout', () => {
  it('horizontal は今までの盤面の枠・飾りの位置と同じ', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const maze = generateMaze(6, 4, 10, createSeededRandom(seed))
      const layout = boardLayout(maze, 'horizontal')
      expect(layout.box).toEqual(boardBox(maze))
      expect(layout.startLabel).toEqual({ x: -0.5 - BOARD_MARGIN_LEFT / 2, y: maze.start.row })
      expect(layout.shop).toEqual({
        x: maze.goal.col + SHOP_OFFSET_X,
        y: maze.goal.row + SHOP_OFFSET_Y,
      })
      expect(layout.shopLabel).toEqual({
        x: maze.goal.col + SHOP_LABEL_OFFSET_X,
        y: maze.goal.row + SHOP_LABEL_OFFSET_Y,
      })
      expect(layout.shopFruit).toEqual(shopFruitPosition(maze))
    }
  })

  it('vertical の枠は、めいろの縦と横を入れかえた大きさに余白を足したもの', () => {
    for (const { cols, rows } of Object.values(MAZE_SIZES)) {
      const box = boardLayout({ ...FIXED, cols, rows }, 'vertical').box
      expect(box.x).toBeCloseTo(-0.5 - VERTICAL_MARGIN_X)
      expect(box.y).toBeCloseTo(-0.5 - VERTICAL_MARGIN_TOP)
      expect(box.width).toBeCloseTo(rows + VERTICAL_MARGIN_X * 2)
      expect(box.height).toBeCloseTo(VERTICAL_MARGIN_TOP + cols + VERTICAL_MARGIN_BOTTOM)
    }
  })

  it('vertical では「スタート」がスタートの真上の余白に、おみせがゴールの真下の余白にあり、枠の中に入る', () => {
    for (const level of LEVELS) {
      const { cols, rows, minPathCells } = MAZE_SIZES[level]
      for (const seed of SEEDS.slice(0, 50)) {
        const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
        const layout = boardLayout(maze, 'vertical')
        // スタートは左端の列 → 表示では上端の行。その上の余白
        expect(layout.startLabel.x).toBe(maze.start.row)
        expect(layout.startLabel.y).toBeLessThan(-0.5)
        expect(inside(layout.box, layout.startLabel)).toBe(true)
        // ゴールは右端の列 → 表示では下端の行。その下の余白
        const bottomEdge = maze.cols - 0.5
        for (const point of [layout.shop, layout.shopLabel, layout.shopFruit]) {
          expect(point.x).toBe(maze.goal.row)
          expect(point.y).toBeGreaterThanOrEqual(bottomEdge)
          expect(inside(layout.box, point)).toBe(true)
        }
        // おみせの絵の下の端が枠に入り、「おみせ」の文字は絵より下
        expect(layout.shop.y + SHOP_SIZE / 2).toBeLessThanOrEqual(layout.box.y + layout.box.height)
        expect(layout.shopLabel.y).toBeGreaterThan(layout.shop.y + SHOP_SIZE / 2)
      }
    }
  })
})

describe('boardLayout（縦長の盤に入るもの）', () => {
  it('vertical で、すべてのマス・くだもの・おみせの絵が盤の枠に入る', () => {
    for (const level of LEVELS) {
      const { cols, rows, minPathCells } = MAZE_SIZES[level]
      for (const seed of SEEDS.slice(0, 50)) {
        const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
        const layout = boardLayout(maze, 'vertical')
        const box = layout.box
        const fits = (center: MazePosition, half: number) =>
          center.x - half >= box.x - 1e-9 &&
          center.x + half <= box.x + box.width + 1e-9 &&
          center.y - half >= box.y - 1e-9 &&
          center.y + half <= box.y + box.height + 1e-9
        for (let col = 0; col < maze.cols; col++) {
          for (let row = 0; row < maze.rows; row++) {
            expect(fits(toDisplayPosition({ x: col, y: row }, 'vertical'), 0.5)).toBe(true)
          }
        }
        expect(fits(toDisplayPosition(cellCenter(maze.start), 'vertical'), FRUIT_SIZE / 2)).toBe(
          true,
        )
        expect(fits(layout.shopFruit, FRUIT_SIZE / 2)).toBe(true)
        expect(fits(layout.shop, SHOP_SIZE / 2)).toBe(true)
      }
    }
  })
})

describe('toMazePoint（向きあり）', () => {
  it('horizontal を指定しても、指定しないときと同じ結果になる', () => {
    const box = boardBox(FIXED)
    const rect = { left: 10, top: 20, width: box.width * 100, height: box.height * 100 }
    const point = { x: 123, y: 87 }
    expect(toMazePoint(point, rect, FIXED, 'horizontal')).toEqual(toMazePoint(point, rect, FIXED))
  })

  it('vertical では、表示のマス (row, col) の中心が、本来のマス (col, row) の中心になる', () => {
    const unit = 60
    for (const level of LEVELS) {
      const { cols, rows, minPathCells } = MAZE_SIZES[level]
      for (const seed of SEEDS.slice(0, 20)) {
        const maze = generateMaze(cols, rows, minPathCells, createSeededRandom(seed))
        const box = boardLayout(maze, 'vertical').box
        const rect = { left: 5, top: 7, width: box.width * unit, height: box.height * unit }
        for (let col = 0; col < maze.cols; col++) {
          for (let row = 0; row < maze.rows; row++) {
            // 表示では横が row、縦が col
            const screen = { x: 5 + (row - box.x) * unit, y: 7 + (col - box.y) * unit }
            const result = toMazePoint(screen, rect, maze, 'vertical')
            expect(result.x).toBeCloseTo(col)
            expect(result.y).toBeCloseTo(row)
          }
        }
      }
    }
  })

  it('vertical でも、幅が 0 の枠ではスタートの中心を返す', () => {
    expect(
      toMazePoint({ x: 5, y: 5 }, { left: 0, top: 0, width: 0, height: 0 }, FIXED, 'vertical'),
    ).toEqual(cellCenter(FIXED.start))
  })
})

describe('縦長の盤の壁', () => {
  it('生成しためいろを vertical で表示すると、スタートの上・ゴールの下だけ外枠が開いている', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const maze = generateMaze(6, 4, 10, createSeededRandom(seed))
      const list = wallSegments(maze).map((w) => toDisplaySegment(w, 'vertical'))
      const has = (x1: number, y1: number, x2: number, y2: number) =>
        list.some((w) => w.x1 === x1 && w.y1 === y1 && w.x2 === x2 && w.y2 === y2)
      // 表示の横は row（0〜rows-1）、縦は col（0〜cols-1）
      for (let row = 0; row < maze.rows; row++) {
        expect(has(row - 0.5, -0.5, row + 0.5, -0.5)).toBe(row !== maze.start.row)
        expect(has(row - 0.5, maze.cols - 0.5, row + 0.5, maze.cols - 0.5)).toBe(
          row !== maze.goal.row,
        )
      }
    }
  })
})
