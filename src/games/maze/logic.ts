import type { Point, Rect } from '@/utils/pointer'
import { randomInt, shuffle, type RandomFn } from '@/utils/random'
import {
  CORNER_TOLERANCE,
  BOARD_MARGIN_LEFT,
  BOARD_MARGIN_RIGHT,
  BOARD_MARGIN_Y,
  GOAL_REACH,
  MAX_GENERATION_ATTEMPTS,
  MAZE_SIZES,
  SHOP_FRUIT_OFFSET_X,
  SHOP_LABEL_OFFSET_X,
  SHOP_LABEL_OFFSET_Y,
  SHOP_OFFSET_X,
  SHOP_OFFSET_Y,
  VERTICAL_MARGIN_BOTTOM,
  VERTICAL_MARGIN_TOP,
  VERTICAL_MARGIN_X,
  VERTICAL_SHOP_FRUIT_OFFSET_Y,
  VERTICAL_SHOP_LABEL_OFFSET_Y,
  VERTICAL_SHOP_OFFSET_Y,
} from './constants'
import { FRUITS } from './data'
import type {
  BoardBox,
  BoardLayout,
  BoardOrientation,
  Cell,
  Direction,
  Fruit,
  Maze,
  MazeLevelId,
  MazePosition,
  MazeQuestion,
  OpenSides,
  WallSegment,
} from './types'

/** 位置の計算で「同じ」とみなす誤差（画面上では 1px よりはるかに小さい） */
const EPSILON = 1e-6

const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right']

const STEPS: Readonly<Record<Direction, Readonly<{ dx: number; dy: number }>>> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
}

const OPPOSITE: Readonly<Record<Direction, Direction>> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
}

/** props の level（文字列）をレベルに絞る。不正な値はやさしい */
export function toMazeLevel(level: string | null): MazeLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

function neighbor(cell: Cell, direction: Direction): Cell {
  const { dx, dy } = STEPS[direction]
  return { col: cell.col + dx, row: cell.row + dy }
}

function isInside(maze: Pick<Maze, 'cols' | 'rows'>, cell: Cell): boolean {
  return cell.col >= 0 && cell.col < maze.cols && cell.row >= 0 && cell.row < maze.rows
}

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row
}

/** そのマスからその方向に壁がなく、めいろの外でなければ true */
export function canMove(maze: Maze, cell: Cell, direction: Direction): boolean {
  if (!isInside(maze, cell) || !isInside(maze, neighbor(cell, direction))) return false
  return maze.openings[cell.row * maze.cols + cell.col]?.[direction] ?? false
}

/** from から to までの道（両端を含む）。輪のないめいろでは 1 通りに決まる。行けなければ空配列 */
export function findPath(maze: Maze, from: Cell, to: Cell): Cell[] {
  const key = (cell: Cell) => cell.row * maze.cols + cell.col
  const previous = new Map<number, Cell | null>([[key(from), null]])
  const queue: Cell[] = [from]
  for (let cell = queue.shift(); cell; cell = queue.shift()) {
    if (sameCell(cell, to)) break
    for (const direction of DIRECTIONS) {
      if (!canMove(maze, cell, direction)) continue
      const next = neighbor(cell, direction)
      if (previous.has(key(next))) continue
      previous.set(key(next), cell)
      queue.push(next)
    }
  }
  if (!previous.has(key(to))) return []
  const path: Cell[] = []
  for (let cell: Cell | null | undefined = to; cell; cell = previous.get(key(cell))) {
    path.unshift(cell)
  }
  return path
}

/** ランダムな深さ優先の穴掘りで、輪のない（道が 1 通りの）めいろを 1 つ作る */
function carveMaze(cols: number, rows: number, random: RandomFn): Maze {
  const openings: Record<Direction, boolean>[] = Array.from({ length: cols * rows }, () => ({
    up: false,
    down: false,
    left: false,
    right: false,
  }))
  const size = { cols, rows }
  const start: Cell = { col: 0, row: randomInt(0, rows - 1, random) }
  const goal: Cell = { col: cols - 1, row: randomInt(0, rows - 1, random) }
  const visited = new Set<number>([start.row * cols + start.col])
  const stack: Cell[] = [start]

  while (stack.length > 0) {
    const cell = stack.at(-1)
    if (!cell) break
    const candidates = shuffle(DIRECTIONS, random).filter((direction) => {
      const next = neighbor(cell, direction)
      return isInside(size, next) && !visited.has(next.row * cols + next.col)
    })
    const direction = candidates[0]
    if (!direction) {
      stack.pop()
      continue
    }
    const next = neighbor(cell, direction)
    const here = openings[cell.row * cols + cell.col]
    const there = openings[next.row * cols + next.col]
    if (here && there) {
      here[direction] = true
      there[OPPOSITE[direction]] = true
    }
    visited.add(next.row * cols + next.col)
    stack.push(next)
  }

  return { cols, rows, openings, start, goal }
}

/**
 * めいろを作る。スタートは左端・ゴールは右端（段はランダム）。
 * ゴールまでの道のり（スタート・ゴールを含むマスの数）が minPathCells 未満なら作り直し、
 * MAX_GENERATION_ATTEMPTS 回で届かなければ、それまでで道のりが最も長いものを返す。
 */
export function generateMaze(
  cols: number,
  rows: number,
  minPathCells: number,
  random: RandomFn = Math.random,
): Maze {
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 2 || rows < 1) {
    throw new RangeError(`generateMaze: 大きさが正しくありません（cols=${cols}, rows=${rows}）`)
  }
  let best: { maze: Maze; length: number } | null = null
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const maze = carveMaze(cols, rows, random)
    const length = findPath(maze, maze.start, maze.goal).length
    if (length >= minPathCells) return maze
    if (!best || length > best.length) best = { maze, length }
  }
  // MAX_GENERATION_ATTEMPTS は 1 以上なので、ここでは必ず best がある
  return best ? best.maze : carveMaze(cols, rows, random)
}

function openSidesKey(sides: OpenSides): string {
  return DIRECTIONS.map((direction) => (sides[direction] ? '1' : '0')).join('')
}

/** めいろの形を表す文字列（同じめいろかどうかの比較用） */
export function mazeKey(maze: Maze): string {
  const cells = maze.openings.map(openSidesKey).join(',')
  const { start, goal } = maze
  return `${maze.cols}x${maze.rows}:${start.col},${start.row}-${goal.col},${goal.row}:${cells}`
}

/**
 * 出題するくだものの並び。一覧をシャッフルして順に使い、全部使ったら次の周へ。
 * 周の切れ目で同じくだものが続かないようにする。
 */
export function fruitSequence(
  count: number,
  random: RandomFn = Math.random,
  fruits: readonly Fruit[] = FRUITS,
): Fruit[] {
  const result: Fruit[] = []
  while (result.length < count && fruits.length > 0) {
    const round = shuffle(fruits, random)
    const [first, second] = round
    if (first && second && first.id === result.at(-1)?.id) {
      round[0] = second
      round[1] = first
    }
    result.push(...round.slice(0, count - result.length))
  }
  return result
}

/** count 問を作る。続く 2 問が同じめいろにならない */
export function generateQuestions(
  level: MazeLevelId,
  count: number,
  random: RandomFn = Math.random,
): MazeQuestion[] {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（count=${count}）`)
  }
  const { cols, rows, minPathCells } = MAZE_SIZES[level]
  const fruits = fruitSequence(count, random)
  const questions: MazeQuestion[] = []
  for (const fruit of fruits) {
    const previous = questions.at(-1)
    const previousKey = previous ? mazeKey(previous.maze) : null
    let maze = generateMaze(cols, rows, minPathCells, random)
    for (let i = 0; i < MAX_GENERATION_ATTEMPTS && mazeKey(maze) === previousKey; i++) {
      maze = generateMaze(cols, rows, minPathCells, random)
    }
    questions.push({ maze, fruit })
  }
  return questions
}

/** マスの中心 */
export function cellCenter(cell: Cell): MazePosition {
  return { x: cell.col, y: cell.row }
}

/** 誤差を丸めて、整数に十分近い座標は整数にそろえる */
function normalize(position: MazePosition): MazePosition {
  const snap = (value: number) =>
    Math.abs(value - Math.round(value)) < EPSILON ? Math.round(value) : value
  return { x: snap(position.x), y: snap(position.y) }
}

function isAtCellCenter(position: MazePosition): boolean {
  return Number.isInteger(position.x) && Number.isInteger(position.y)
}

function distance(a: MazePosition, b: MazePosition): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** 通路の線（隣どうしのマスの中心を結ぶ線） */
type Corridor = readonly [MazePosition, MazePosition]

/** 今の位置から動ける線。マスの中心なら壁のない方向の線すべて、線の途中ならその線だけ */
function corridorsFrom(maze: Maze, position: MazePosition): Corridor[] {
  if (isAtCellCenter(position)) {
    const cell: Cell = { col: position.x, row: position.y }
    return DIRECTIONS.filter((direction) => canMove(maze, cell, direction)).map((direction) => [
      position,
      cellCenter(neighbor(cell, direction)),
    ])
  }
  if (Number.isInteger(position.y)) {
    const left: Cell = { col: Math.floor(position.x), row: position.y }
    return canMove(maze, left, 'right')
      ? [[cellCenter(left), cellCenter(neighbor(left, 'right'))]]
      : []
  }
  if (Number.isInteger(position.x)) {
    const top: Cell = { col: position.x, row: Math.floor(position.y) }
    return canMove(maze, top, 'down') ? [[cellCenter(top), cellCenter(neighbor(top, 'down'))]] : []
  }
  // 通路の線の上にない位置（どちらの座標も整数でない）からは動けない
  return []
}

/** target を線 a–b に垂直に下ろした点（線の両端で止める） */
function projectOnto(target: MazePosition, [a, b]: Corridor): MazePosition {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSquared = dx * dx + dy * dy
  const t = Math.min(
    1,
    Math.max(0, ((target.x - a.x) * dx + (target.y - a.y) * dy) / lengthSquared),
  )
  return normalize({ x: a.x + dx * t, y: a.y + dy * t })
}

/**
 * なぞる操作で、from から通路の線の上だけを動いて target（指の位置）に最も近づける位置を返す。
 * 線の上しか動かないので、指を速く動かしても壁を通り抜けず、途中のマスも必ず通る。
 */
export function moveAlongPath(maze: Maze, from: MazePosition, target: MazePosition): MazePosition {
  let current = normalize(from)
  const maxSteps = maze.cols * maze.rows * 2
  for (let step = 0; step < maxSteps; step++) {
    let best = current
    let bestDistance = distance(current, target)
    for (const candidate of nextCandidates(maze, current, target)) {
      const candidateDistance = distance(candidate, target)
      if (candidateDistance < bestDistance - EPSILON) {
        best = candidate
        bestDistance = candidateDistance
      }
    }
    if (best === current) break
    current = best
    // ゴールに着いたら、その先へは進まない（速くなぞってもゴールを通り過ぎない）
    if (isAtCellCenter(current) && sameCell(cellOf(current), maze.goal)) break
  }
  return current
}

/**
 * 今の位置から 1 回で動ける先の候補（target に最も近い点）。
 * 今の線の上に加えて、角（線の端のマス）が CORNER_TOLERANCE 以内なら、角の先の線の上も候補にする。
 * 角がゴールなら、その先へは進まずゴールの中心を候補にする。
 */
function nextCandidates(maze: Maze, current: MazePosition, target: MazePosition): MazePosition[] {
  const corridors = corridorsFrom(maze, current)
  const candidates = corridors.map((corridor) => projectOnto(target, corridor))
  if (isAtCellCenter(current)) return candidates
  for (const corner of corridors[0] ?? []) {
    if (distance(current, corner) > CORNER_TOLERANCE) continue
    if (sameCell(cellOf(corner), maze.goal)) {
      candidates.push(corner)
      continue
    }
    for (const corridor of corridorsFrom(maze, corner))
      candidates.push(projectOnto(target, corridor))
  }
  return candidates
}

function cellOf(position: MazePosition): Cell {
  return { col: Math.round(position.x), row: Math.round(position.y) }
}

/** タップの代替操作。マスの中心にいて、cell が通じている隣のマスなら、その中心。それ以外は null */
export function stepToCell(maze: Maze, from: MazePosition, cell: Cell): MazePosition | null {
  if (!isAtCellCenter(from)) return null
  const here = cellOf(from)
  const direction = DIRECTIONS.find((d) => sameCell(neighbor(here, d), cell))
  return direction && canMove(maze, here, direction) ? cellCenter(cell) : null
}

/** 指を離したとき、今いる線の両端のうち近いほうのマスの中心に合わせる */
export function snapToCell(maze: Maze, position: MazePosition): MazePosition {
  const normalized = normalize(position)
  if (isAtCellCenter(normalized)) return normalized
  const corridor = corridorsFrom(maze, normalized)[0]
  if (!corridor) return cellCenter(cellOf(normalized))
  const [a, b] = corridor
  return distance(normalized, a) <= distance(normalized, b) ? a : b
}

/** ゴールのマスの中心から GOAL_REACH 以内ならゴール */
export function isAtGoal(maze: Maze, position: MazePosition): boolean {
  return distance(position, cellCenter(maze.goal)) <= GOAL_REACH + EPSILON
}

/** スタートの中心から今の位置までの道筋の折れ線。来た道を戻れば短くなる */
export function trailPoints(maze: Maze, position: MazePosition): MazePosition[] {
  const normalized = normalize(position)
  if (isAtCellCenter(normalized)) {
    return findPath(maze, maze.start, cellOf(normalized)).map(cellCenter)
  }
  const corridor = corridorsFrom(maze, normalized)[0]
  if (!corridor) return [cellCenter(maze.start)]
  const [pathA, pathB] = corridor.map((end) => findPath(maze, maze.start, cellOf(end)))
  // スタート側（道が短いほう）の端までの道に、今の位置を足す
  const behind = pathA && pathB && pathB.length < pathA.length ? pathB : (pathA ?? [])
  return [...behind.map(cellCenter), normalized]
}

/** ゴールしたあとのくだものの位置（ゴールの右、おみせの前） */
export function shopFruitPosition(maze: Maze): MazePosition {
  return { x: maze.goal.col + SHOP_FRUIT_OFFSET_X, y: maze.goal.row + SHOP_OFFSET_Y }
}

/** 描く壁の一覧。外枠を含み、スタートの左・ゴールの右だけ外枠を開ける */
export function wallSegments(maze: Maze): WallSegment[] {
  const walls: WallSegment[] = []
  for (let row = 0; row < maze.rows; row++) {
    for (let col = 0; col < maze.cols; col++) {
      const cell: Cell = { col, row }
      const left = col - 0.5
      const right = col + 0.5
      const top = row - 0.5
      const bottom = row + 0.5
      // 各マスの上と左を描き、右端の列は右、下端の段は下も描く（同じ線を 2 回描かない）
      if (!canMove(maze, cell, 'up')) walls.push({ x1: left, y1: top, x2: right, y2: top })
      if (!canMove(maze, cell, 'left') && !sameCell(cell, maze.start)) {
        walls.push({ x1: left, y1: top, x2: left, y2: bottom })
      }
      if (col === maze.cols - 1 && !sameCell(cell, maze.goal)) {
        walls.push({ x1: right, y1: top, x2: right, y2: bottom })
      }
      if (row === maze.rows - 1) walls.push({ x1: left, y1: bottom, x2: right, y2: bottom })
    }
  }
  return walls
}

/** 盤面全体の枠（横長の盤）。めいろと左右上下の余白を含む */
export function boardBox(maze: Pick<Maze, 'cols' | 'rows'>): BoardBox {
  return {
    x: -0.5 - BOARD_MARGIN_LEFT,
    y: -0.5 - BOARD_MARGIN_Y,
    width: BOARD_MARGIN_LEFT + maze.cols + BOARD_MARGIN_RIGHT,
    height: maze.rows + BOARD_MARGIN_Y * 2,
  }
}

/**
 * めいろの座標を表示の座標にする。vertical は縦と横の入れかえ（左上と右下を結ぶ線で折り返す。左端→上端、右端→下端）。
 * めいろの生成・移動・判定はいつもめいろの座標で行い、縦長の盤は描くときと指の位置を読むときだけ入れかえる
 */
export function toDisplayPosition(
  position: MazePosition,
  orientation: BoardOrientation,
): MazePosition {
  return orientation === 'vertical' ? { x: position.y, y: position.x } : position
}

/** 表示の座標をめいろの座標に戻す（入れかえは 2 回で元に戻るので、中身は toDisplayPosition と同じ） */
export function fromDisplayPosition(
  position: MazePosition,
  orientation: BoardOrientation,
): MazePosition {
  return toDisplayPosition(position, orientation)
}

/** 壁の線を表示の座標にする */
export function toDisplaySegment(segment: WallSegment, orientation: BoardOrientation): WallSegment {
  if (orientation === 'horizontal') return segment
  return { x1: segment.y1, y1: segment.x1, x2: segment.y2, y2: segment.x2 }
}

/** 盤に描くものの位置（表示の座標）。vertical はスタートを上・おみせを下に置く */
export function boardLayout(maze: Maze, orientation: BoardOrientation): BoardLayout {
  const { start, goal } = maze
  if (orientation === 'horizontal') {
    return {
      box: boardBox(maze),
      // 「スタート」は左の余白の真ん中（めいろの左端は -0.5）
      startLabel: { x: -0.5 - BOARD_MARGIN_LEFT / 2, y: start.row },
      shop: { x: goal.col + SHOP_OFFSET_X, y: goal.row + SHOP_OFFSET_Y },
      shopLabel: { x: goal.col + SHOP_LABEL_OFFSET_X, y: goal.row + SHOP_LABEL_OFFSET_Y },
      shopFruit: shopFruitPosition(maze),
    }
  }
  // 表示の横はめいろの row、縦はめいろの col
  return {
    box: {
      x: -0.5 - VERTICAL_MARGIN_X,
      y: -0.5 - VERTICAL_MARGIN_TOP,
      width: maze.rows + VERTICAL_MARGIN_X * 2,
      height: VERTICAL_MARGIN_TOP + maze.cols + VERTICAL_MARGIN_BOTTOM,
    },
    // 「スタート」は上の余白の真ん中、スタートの真上
    startLabel: { x: start.row, y: -0.5 - VERTICAL_MARGIN_TOP / 2 },
    shop: { x: goal.row, y: goal.col + VERTICAL_SHOP_OFFSET_Y },
    shopLabel: { x: goal.row, y: goal.col + VERTICAL_SHOP_LABEL_OFFSET_Y },
    shopFruit: { x: goal.row, y: goal.col + VERTICAL_SHOP_FRUIT_OFFSET_Y },
  }
}

/** 画面の位置（px）を、めいろの座標に直す。boardRect は盤面全体の枠（px） */
export function toMazePoint(
  point: Point,
  boardRect: Rect,
  maze: Maze,
  orientation: BoardOrientation = 'horizontal',
): MazePosition {
  const box = boardLayout(maze, orientation).box
  if (boardRect.width <= 0) return cellCenter(maze.start)
  const scale = box.width / boardRect.width
  return fromDisplayPosition(
    {
      x: box.x + (point.x - boardRect.left) * scale,
      y: box.y + (point.y - boardRect.top) * scale,
    },
    orientation,
  )
}
