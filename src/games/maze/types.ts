export type MazeLevelId = 'beginner' | 'intermediate'

/** マス（左上が col 0・row 0） */
export interface Cell {
  readonly col: number
  readonly row: number
}

export type Direction = 'up' | 'down' | 'left' | 'right'

/** 1 マスの、壁がなく進める方向 */
export type OpenSides = Readonly<Record<Direction, boolean>>

export interface Maze {
  readonly cols: number
  readonly rows: number
  /** マスごとの進める方向。添字は row * cols + col */
  readonly openings: readonly OpenSides[]
  /** スタート（左端の列） */
  readonly start: Cell
  /** ゴール（右端の列） */
  readonly goal: Cell
}

/**
 * めいろの中の位置（マス単位。マス (col, row) の中心が (col, row)）。
 * くだものは常に「マスの中心」か「通じている隣どうしのマスの中心を結ぶ線の上」にいる。
 */
export interface MazePosition {
  readonly x: number
  readonly y: number
}

export interface Fruit {
  readonly id: string
  /** 指示文に使う名前（例：りんご） */
  readonly name: string
  /** 表示する絵文字 */
  readonly emoji: string
}

export interface MazeQuestion {
  readonly maze: Maze
  readonly fruit: Fruit
}

/** 壁 1 本（めいろの座標。マスの境目は 0.5 刻み） */
export interface WallSegment {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}

/** めいろの大きさとゴールまでの道のりの下限（スタート・ゴールを含むマスの数） */
export interface MazeSize {
  readonly cols: number
  readonly rows: number
  readonly minPathCells: number
}

/**
 * めいろの盤の向き（表示だけ。めいろそのものは変えない）
 * - horizontal：スタートが左・おみせが右（基本）
 * - vertical：縦と横を入れかえて表示する。スタートが上・おみせが下（せまい画面＝スマホの縦向き）
 */
export type BoardOrientation = 'horizontal' | 'vertical'

/** 盤面全体の枠（表示の座標。SVG の viewBox に使う） */
export interface BoardBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** 盤に描くものの位置（表示の座標。単位はマス） */
export interface BoardLayout {
  /** 盤全体の枠 */
  readonly box: BoardBox
  /** 「スタート」の文字の中心 */
  readonly startLabel: MazePosition
  /** おみせの絵の中心 */
  readonly shop: MazePosition
  /** 「おみせ」の文字の中心 */
  readonly shopLabel: MazePosition
  /** ゴールしたあとのくだものの位置（おみせの前） */
  readonly shopFruit: MazePosition
}
