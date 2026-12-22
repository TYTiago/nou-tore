/** レベル：やさしい（＋−・10 まで）／ふつう（＋−・くり上がり、九九の×）／むずかしい（＋−・2 けた、九九の×÷） */
export type AddSubLevelId = 'easy' | 'normal' | 'hard'

/** 演算：足し算／引き算／掛け算／割り算 */
export type Operator = 'add' | 'sub' | 'mul' | 'div'

/** 式（「左 演算 右」） */
export interface Equation {
  readonly left: number
  readonly operator: Operator
  readonly right: number
}

/** 数の範囲（min 以上 max 以下） */
export interface NumberRange {
  readonly min: number
  readonly max: number
}

/** レベル・演算ごとの式の決まり */
export interface EquationRule {
  readonly left: NumberRange
  readonly right: NumberRange
  readonly answer: NumberRange
  /** true なら、必ず繰り上がり（足し算）・繰り下がり（引き算）のある式だけにする */
  readonly regroup: boolean
}

/** 1 問分のデータ */
export interface AddSubQuestion extends Equation {
  readonly answer: number
  /** 選択肢 3 つ。小さい順。必ず answer を含む */
  readonly choices: readonly number[]
}
