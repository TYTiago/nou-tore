import type { Hand, InstructionParts, JankenGoal } from './types'

/** 回答ボタンの並び（いつもこの順で固定する） */
export const HANDS: readonly Hand[] = ['rock', 'scissors', 'paper']

export const HAND_LABELS: Readonly<Record<Hand, string>> = {
  rock: 'グー',
  scissors: 'チョキ',
  paper: 'パー',
}

/** その手が勝つ相手の手 */
export const BEATS: Readonly<Record<Hand, Hand>> = {
  rock: 'scissors',
  scissors: 'paper',
  paper: 'rock',
}

export const GOALS: readonly JankenGoal[] = ['win', 'lose', 'draw']

/** 上の段の指示文（どの問題でも同じ。問題ごとの指示は中央の枠の中に出す） */
export const FRAME_INSTRUCTION = 'いわれたとおりに 手を えらんでください'

/** 問題ごとの指示文（emphasis を枠で囲んで目立たせる）。分かち書きの空白も含める（空白の所だけで改行する） */
export const INSTRUCTION_PARTS: Readonly<Record<JankenGoal, InstructionParts>> = {
  win: { before: 'あいてに ', emphasis: 'かって', after: ' ください' },
  lose: { before: 'あいてに ', emphasis: 'まけて', after: ' ください' },
  draw: { before: '', emphasis: 'あいこ', after: 'に してください' },
}

/** 1 問で回答できる回数 */
export const MAX_ATTEMPTS = 2
