/** じゃんけんの手（rock＝グー、scissors＝チョキ、paper＝パー） */
export type Hand = 'rock' | 'scissors' | 'paper'

/** 指示（win＝かって、lose＝まけて、draw＝あいこに） */
export type JankenGoal = 'win' | 'lose' | 'draw'

/** 自分の手から見た結果 */
export type JankenResult = 'win' | 'lose' | 'draw'

export interface JankenQuestion {
  /** 相手の手 */
  readonly opponent: Hand
  readonly goal: JankenGoal
  /** 正解の手 */
  readonly answer: Hand
}

/** 指示文を 3 つに分けたもの（emphasis を枠で囲んで目立たせる） */
export interface InstructionParts {
  readonly before: string
  readonly emphasis: string
  readonly after: string
}
