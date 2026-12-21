export type CalcSignLevelId = 'easy' | 'normal' | 'hard'

/** 式のまん中の記号 */
export type Operator = 'add' | 'sub' | 'mul' | 'div'

/** 式（「左 記号 右」） */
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

/** 記号ごとの数の範囲（OPERAND_RULES の 1 つ分） */
export interface OperandRule {
  readonly left: NumberRange
  readonly right: NumberRange
  readonly result: NumberRange
}

/** 1 問分のデータ。operator が □ に入る正解の記号 */
export interface CalcSignQuestion extends Equation {
  /** 式の答え（「＝」の右に出す数） */
  readonly result: number
}
