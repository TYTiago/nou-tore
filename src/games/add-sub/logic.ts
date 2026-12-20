import { pickOne, randomInt, shuffle, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import type { AddSubLevelId, AddSubQuestion, Equation, EquationRule, Operator } from './types'

/** 選択肢の数 */
export const CHOICE_COUNT = 3

/** 1 問あたりの回答の回数 */
export const MAX_ATTEMPTS = 2

/** 選択肢の数の範囲（0 より大きく 99 以下） */
export const MIN_CHOICE = 1
export const MAX_CHOICE = 99

/** まちがいの選択肢を作るときの、正解との差 */
export const DISTRACTOR_OFFSETS: Readonly<Record<AddSubLevelId, readonly number[]>> = {
  easy: [-2, -1, 1, 2],
  normal: [-2, -1, 1, 2],
  // 十の位のまちがい（±10）も入れる
  hard: [-10, -2, -1, 1, 2, 10],
}

/** 式に表示する記号（全角の「＋」と、ハイフンより長いマイナス記号 U+2212） */
export const OPERATOR_SYMBOLS: Readonly<Record<Operator, string>> = {
  add: '＋',
  sub: '−',
}

/** 読み上げ用の言葉 */
export const OPERATOR_READINGS: Readonly<Record<Operator, string>> = {
  add: 'たす',
  sub: 'ひく',
}

/** 十進数の位取り（一の位を取り出す） */
const RADIX = 10

/**
 * レベル・演算ごとの数の範囲と条件（要件書 4.1 の表をそのまま定数にしたもの）。
 * どのレベルも、0 を使う式・答えが 0 の式は範囲の上でできない。
 */
export const LEVEL_RULES: Readonly<
  Record<AddSubLevelId, Readonly<Record<Operator, EquationRule>>>
> = {
  easy: {
    add: {
      left: { min: 1, max: 9 },
      right: { min: 1, max: 9 },
      answer: { min: 2, max: 10 },
      regroup: false,
    },
    sub: {
      left: { min: 2, max: 9 },
      right: { min: 1, max: 8 },
      answer: { min: 1, max: 8 },
      regroup: false,
    },
  },
  normal: {
    add: {
      left: { min: 2, max: 9 },
      right: { min: 2, max: 9 },
      answer: { min: 11, max: 18 },
      regroup: true,
    },
    sub: {
      left: { min: 11, max: 18 },
      right: { min: 2, max: 9 },
      answer: { min: 2, max: 9 },
      regroup: true,
    },
  },
  hard: {
    add: {
      left: { min: 10, max: 89 },
      right: { min: 10, max: 89 },
      answer: { min: 20, max: 99 },
      regroup: false,
    },
    sub: {
      left: { min: 11, max: 99 },
      right: { min: 10, max: 98 },
      answer: { min: 1, max: 89 },
      regroup: false,
    },
  },
}

export function toAddSubLevel(level: string | null): AddSubLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

export function calculate(equation: Equation): number {
  return equation.operator === 'add'
    ? equation.left + equation.right
    : equation.left - equation.right
}

/** 繰り上がり（足し算）・繰り下がり（引き算）があるか */
function hasRegrouping(equation: Equation): boolean {
  const leftOnes = equation.left % RADIX
  const rightOnes = equation.right % RADIX
  return equation.operator === 'add' ? leftOnes + rightOnes >= RADIX : leftOnes < rightOnes
}

function follows(rule: EquationRule, equation: Equation): boolean {
  const answer = calculate(equation)
  if (answer < rule.answer.min || answer > rule.answer.max) return false
  return !rule.regroup || hasRegrouping(equation)
}

/** 決まりを満たす式をすべて列挙する（左の数の小さい順 → 右の数の小さい順） */
export function listEquations(level: AddSubLevelId, operator: Operator): Equation[] {
  const rule = LEVEL_RULES[level][operator]
  const equations: Equation[] = []
  for (let left = rule.left.min; left <= rule.left.max; left++) {
    for (let right = rule.right.min; right <= rule.right.max; right++) {
      const equation: Equation = { left, operator, right }
      if (follows(rule, equation)) equations.push(equation)
    }
  }
  return equations
}

/** 同じ式かを判定するキー。足し算は左右を入れかえても同じ式とみなす（3＋4 と 4＋3） */
export function equationKey(equation: Equation): string {
  const { left, operator, right } = equation
  return operator === 'add'
    ? `add:${Math.min(left, right)}:${Math.max(left, right)}`
    : `sub:${left}:${right}`
}

/** 足し算と引き算をほぼ半分ずつ（奇数なら余り 1 問をどちらかへ）にして、順番をランダムにする */
export function operatorSequence(count: number, random: RandomFn = Math.random): Operator[] {
  const half = Math.floor(count / 2)
  const operators: Operator[] = [
    ...Array.from({ length: half }, (): Operator => 'add'),
    ...Array.from({ length: half }, (): Operator => 'sub'),
  ]
  if (count % 2 === 1) operators.push(pickOne<Operator>(['add', 'sub'], random))
  return shuffle(operators, random)
}

/** 正解に近いまちがいを 2 つ選び、正解と合わせて小さい順に並べる */
export function createChoices(
  answer: number,
  level: AddSubLevelId,
  random: RandomFn = Math.random,
): number[] {
  if (!Number.isInteger(answer) || answer < MIN_CHOICE || answer > MAX_CHOICE) {
    throw new RangeError(`createChoices: 答えが範囲外です（${answer}）`)
  }
  const candidates = DISTRACTOR_OFFSETS[level]
    .map((offset) => answer + offset)
    .filter((n) => n >= MIN_CHOICE && n <= MAX_CHOICE)
  const distractorCount = CHOICE_COUNT - 1
  if (candidates.length < distractorCount) {
    throw new RangeError(`createChoices: まちがいの選択肢を作れません（${answer}）`)
  }
  const distractors = shuffle(candidates, random).slice(0, distractorCount)
  return [answer, ...distractors].sort((a, b) => a - b)
}

/** count 問の問題を作る。1 回のプレイの中で同じ式は出さない */
export function generateQuestions(
  level: AddSubLevelId,
  count: number,
  random: RandomFn = Math.random,
): AddSubQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  // 演算ごとの候補と、そこから取り出した数。前から順に、残りの中からランダムに選んで入れかえる
  // （シャッフルを途中までだけ行う。選んだ式は戻さないので、むずかしいの約 4000 件でも毎回すべてを調べない）
  const pools: Readonly<Record<Operator, Equation[]>> = {
    add: listEquations(level, 'add'),
    sub: listEquations(level, 'sub'),
  }
  const pickedCounts: Record<Operator, number> = { add: 0, sub: 0 }
  const usedKeys = new Set<string>()

  function pickUnused(operator: Operator): Equation {
    const pool = pools[operator]
    while (pickedCounts[operator] < pool.length) {
      const i = pickedCounts[operator]++
      const j = randomInt(i, pool.length - 1, random)
      const head = pool[i]
      const chosen = pool[j]
      if (head === undefined || chosen === undefined) break
      pool[i] = chosen
      pool[j] = head
      // 足し算の左右の入れかえなど、すでに出した式と同じものはとばす
      if (!usedKeys.has(equationKey(chosen))) return chosen
    }
    throw new RangeError(`generateQuestions: 式が足りません（${level}・${operator}・${count}問）`)
  }

  return operatorSequence(count, random).map((operator) => {
    const equation = pickUnused(operator)
    usedKeys.add(equationKey(equation))
    const answer = calculate(equation)
    return { ...equation, answer, choices: createChoices(answer, level, random) }
  })
}

export function isCorrect(question: AddSubQuestion, choice: number): boolean {
  return choice === question.answer
}

/** 回答の判定（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: AddSubQuestion,
  choice: number,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, choice)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
