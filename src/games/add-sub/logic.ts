import { createQuestionRun } from '@/utils/questionRun'
import { randomInt, shuffle, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import type { AddSubLevelId, AddSubQuestion, Equation, EquationRule, Operator } from './types'

/** 選択肢の数 */
export const CHOICE_COUNT = 3

/** 1 問あたりの回答の回数 */
export const MAX_ATTEMPTS = 2

/** 選択肢の数の範囲（0 より大きく 99 以下） */
export const MIN_CHOICE = 1
export const MAX_CHOICE = 99

/** まちがいの選択肢を作るときの、正解との差（掛け算は distractorOffsets で決める） */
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
  mul: '×',
  div: '÷',
}

/** 読み上げ用の言葉 */
export const OPERATOR_READINGS: Readonly<Record<Operator, string>> = {
  add: 'たす',
  sub: 'ひく',
  mul: 'かける',
  div: 'わる',
}

/** 十進数の位取り（一の位を取り出す） */
const RADIX = 10

/** 九九（1 の段は使わない） */
const MULTIPLICATION_RULE: EquationRule = {
  left: { min: 2, max: 9 },
  right: { min: 2, max: 9 },
  answer: { min: 4, max: 81 },
  regroup: false,
}

/** 九九の逆（必ず割り切れる。1 で割る式・答えが 1 の式は使わない） */
const DIVISION_RULE: EquationRule = {
  left: { min: 4, max: 81 },
  right: { min: 2, max: 9 },
  answer: { min: 2, max: 9 },
  regroup: false,
}

/** レベルごとに出す演算 */
export const LEVEL_OPERATORS: Readonly<Record<AddSubLevelId, readonly Operator[]>> = {
  easy: ['add', 'sub'],
  normal: ['add', 'sub', 'mul'],
  hard: ['add', 'sub', 'mul', 'div'],
}

/**
 * レベル・演算ごとの数の範囲と条件（要件書 4.1 の表をそのまま定数にしたもの）。
 * LEVEL_OPERATORS の演算だけを持つ。どのレベルも、0 を使う式・答えが 0 の式は範囲の上でできない。
 */
export const LEVEL_RULES: Readonly<
  Record<AddSubLevelId, Readonly<Partial<Record<Operator, EquationRule>>>>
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
    mul: MULTIPLICATION_RULE,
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
    mul: MULTIPLICATION_RULE,
    div: DIVISION_RULE,
  },
}

export function toAddSubLevel(level: string | null): AddSubLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

export function calculate(equation: Equation): number {
  const { left, operator, right } = equation
  switch (operator) {
    case 'add':
      return left + right
    case 'sub':
      return left - right
    case 'mul':
      return left * right
    case 'div':
      return left / right
  }
}

/** 繰り上がり（足し算）・繰り下がり（引き算）があるか */
function hasRegrouping(equation: Equation): boolean {
  const leftOnes = equation.left % RADIX
  const rightOnes = equation.right % RADIX
  return equation.operator === 'add' ? leftOnes + rightOnes >= RADIX : leftOnes < rightOnes
}

function follows(rule: EquationRule, equation: Equation): boolean {
  const answer = calculate(equation)
  // 割り切れない割り算は出さない
  if (!Number.isInteger(answer)) return false
  if (answer < rule.answer.min || answer > rule.answer.max) return false
  return !rule.regroup || hasRegrouping(equation)
}

/** 決まりを満たす式をすべて列挙する（左の数の小さい順 → 右の数の小さい順）。そのレベルで出さない演算なら空 */
export function listEquations(level: AddSubLevelId, operator: Operator): Equation[] {
  const rule = LEVEL_RULES[level][operator]
  if (!rule) return []
  const equations: Equation[] = []
  for (let left = rule.left.min; left <= rule.left.max; left++) {
    for (let right = rule.right.min; right <= rule.right.max; right++) {
      const equation: Equation = { left, operator, right }
      if (follows(rule, equation)) equations.push(equation)
    }
  }
  return equations
}

/** 同じ式かを判定するキー。足し算・掛け算は左右を入れかえても同じ式とみなす（3＋4 と 4＋3） */
export function equationKey(equation: Equation): string {
  const { left, operator, right } = equation
  return operator === 'add' || operator === 'mul'
    ? `${operator}:${Math.min(left, right)}:${Math.max(left, right)}`
    : `${operator}:${left}:${right}`
}

/** どの演算もほぼ同じ数ずつ（余りは、ちがう演算にランダムに 1 問ずつ足す）にして、順番をランダムにする */
export function operatorSequence(
  operators: readonly Operator[],
  count: number,
  random: RandomFn = Math.random,
): Operator[] {
  const base = Math.floor(count / operators.length)
  const extras = shuffle(operators, random).slice(0, count % operators.length)
  const sequence = operators.flatMap((operator) =>
    Array.from({ length: base }, (): Operator => operator),
  )
  return shuffle([...sequence, ...extras], random)
}

/** まちがいの選択肢の、正解との差。掛け算は、九九のとなりの答え（7×8 なら 48・49・63・64） */
export function distractorOffsets(equation: Equation, level: AddSubLevelId): readonly number[] {
  const { left, operator, right } = equation
  if (operator === 'mul') return [...new Set([-left, -right, left, right])]
  // 割り算の答えは 1 けたなので、±10 は使わない
  return operator === 'div' ? DISTRACTOR_OFFSETS.easy : DISTRACTOR_OFFSETS[level]
}

/** 正解に近いまちがいを 2 つ選び、正解と合わせて小さい順に並べる */
export function createChoices(
  answer: number,
  offsets: readonly number[],
  random: RandomFn = Math.random,
): number[] {
  if (!Number.isInteger(answer) || answer < MIN_CHOICE || answer > MAX_CHOICE) {
    throw new RangeError(`createChoices: 答えが範囲外です（${answer}）`)
  }
  const candidates = offsets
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
  const operators = LEVEL_OPERATORS[level]
  const pools = new Map(operators.map((operator) => [operator, listEquations(level, operator)]))
  const pickedCounts = new Map<Operator, number>()
  const usedKeys = new Set<string>()

  function pickUnused(operator: Operator): Equation {
    const pool = pools.get(operator) ?? []
    let picked = pickedCounts.get(operator) ?? 0
    while (picked < pool.length) {
      const i = picked++
      pickedCounts.set(operator, picked)
      const j = randomInt(i, pool.length - 1, random)
      const head = pool[i]
      const chosen = pool[j]
      if (head === undefined || chosen === undefined) break
      pool[i] = chosen
      pool[j] = head
      // 足し算・掛け算の左右の入れかえなど、すでに出した式と同じものはとばす
      if (!usedKeys.has(equationKey(chosen))) return chosen
    }
    throw new RangeError(`generateQuestions: 式が足りません（${level}・${operator}・${count}問）`)
  }

  return operatorSequence(operators, count, random).map((operator) => {
    const equation = pickUnused(operator)
    usedKeys.add(equationKey(equation))
    const answer = calculate(equation)
    return {
      ...equation,
      answer,
      choices: createChoices(answer, distractorOffsets(equation, level), random),
    }
  })
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(
  level: AddSubLevelId,
  count: number,
  random: RandomFn = Math.random,
): AddSubQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(level, size, random),
    keyOf: equationKey,
    unique: true,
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
