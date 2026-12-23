import { createQuestionRun } from '@/utils/questionRun'
import { randomInt, shuffle, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import type { CalcSignLevelId, CalcSignQuestion, Equation, OperandRule, Operator } from './types'

/** 4 つの記号。ボタンの並び順（＋・−・×・÷）でもある */
export const OPERATORS: readonly Operator[] = ['add', 'sub', 'mul', 'div']

/** レベルで使う記号（＝ボタンに出す記号）。OPERATORS の順に並べる */
export const LEVEL_OPERATORS: Readonly<Record<CalcSignLevelId, readonly Operator[]>> = {
  easy: ['add', 'sub'],
  normal: ['add', 'sub', 'mul'],
  hard: ['add', 'sub', 'mul', 'div'],
}

/** 1 問あたりの回答の回数の上限 */
export const MAX_ATTEMPTS = 2

/** 同じ記号が続けて正解になってよい数（3 問続けない） */
export const MAX_SAME_IN_A_ROW = 2

/**
 * 表示する記号。全角の「＋」(U+FF0B)、ハイフンより長いマイナス記号「−」(U+2212)、
 * 「×」(U+00D7)、「÷」(U+00F7)。端末で見た目が変わる絵文字は使わない
 */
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

/**
 * 記号ごとの数の範囲（要件書 4.1 の表をそのまま定数にしたもの。どのレベルでも同じ）。
 * ×1・÷1 と、0 を使う式・答えが 0 以下の式は範囲の上でできない。
 */
export const OPERAND_RULES: Readonly<Record<Operator, OperandRule>> = {
  add: { left: { min: 1, max: 9 }, right: { min: 1, max: 9 }, result: { min: 2, max: 18 } },
  sub: { left: { min: 2, max: 18 }, right: { min: 1, max: 9 }, result: { min: 1, max: 9 } },
  // 九九
  mul: { left: { min: 2, max: 9 }, right: { min: 2, max: 9 }, result: { min: 4, max: 81 } },
  // 九九の逆（必ず割り切れる）
  div: { left: { min: 4, max: 81 }, right: { min: 2, max: 9 }, result: { min: 2, max: 9 } },
}

export function toCalcSignLevel(level: string | null): CalcSignLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** 計算の結果。わり算は割り切れるときだけ商を返し、割り切れない・0 で割るときは null */
export function calculate(left: number, operator: Operator, right: number): number | null {
  switch (operator) {
    case 'add':
      return left + right
    case 'sub':
      return left - right
    case 'mul':
      return left * right
    case 'div':
      return right !== 0 && left % right === 0 ? left / right : null
  }
}

/** 「左 □ 右 ＝ 答え」が成り立つ記号を OPERATORS の順で返す */
export function matchingOperators(left: number, right: number, result: number): Operator[] {
  return OPERATORS.filter((operator) => calculate(left, operator, right) === result)
}

/**
 * 範囲を満たし、□ に入る記号がその記号だけに決まる式をすべて列挙する（左の数の小さい順 → 右の数の小さい順）。
 * 当てはまる記号はボタンに出ている記号だけでなく 4 つすべてで調べる（2＋2・2×2・4−2・4÷2 が除かれる）
 */
export function listEquations(operator: Operator): CalcSignQuestion[] {
  const rule = OPERAND_RULES[operator]
  const equations: CalcSignQuestion[] = []
  for (let left = rule.left.min; left <= rule.left.max; left++) {
    for (let right = rule.right.min; right <= rule.right.max; right++) {
      const result = calculate(left, operator, right)
      if (result === null || result < rule.result.min || result > rule.result.max) continue
      if (matchingOperators(left, right, result).length !== 1) continue
      equations.push({ left, operator, right, result })
    }
  }
  return equations
}

/** 同じ式かを判定するキー。足し算・かけ算は左右を入れかえても同じ式とみなす（3＋4 と 4＋3） */
export function equationKey(equation: Equation): string {
  const { left, operator, right } = equation
  return operator === 'add' || operator === 'mul'
    ? `${operator}:${Math.min(left, right)}:${Math.max(left, right)}`
    : `${operator}:${left}:${right}`
}

/** 記号ごとの出題数。どの記号も ⌊count/k⌋ 問で、余りはちがう記号にランダムに 1 問ずつ足す */
function operatorCounts(
  operators: readonly Operator[],
  count: number,
  random: RandomFn,
): Map<Operator, number> {
  const base = Math.floor(count / operators.length)
  const counts = new Map(operators.map((operator) => [operator, base]))
  const extras = shuffle(operators, random).slice(0, count % operators.length)
  for (const operator of extras) counts.set(operator, base + 1)
  return counts
}

/**
 * 正解の記号の並び。記号ごとの数の差は 1 以内で、同じ記号が MAX_SAME_IN_A_ROW をこえて続かない。
 * 前から 1 つずつ、残りがある記号をシャッフルした順に試す（行き詰まったら 1 つ前に戻る）。
 * 数の差が 1 以内なので条件を満たす並びは必ずあり、乱数が固定値でも止まらない。
 */
export function operatorSequence(
  level: CalcSignLevelId,
  count: number,
  random: RandomFn = Math.random,
): Operator[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`operatorSequence: 出題数が正しくありません（${count}）`)
  }
  const operators = LEVEL_OPERATORS[level]
  const remaining = operatorCounts(operators, count, random)
  const sequence: Operator[] = []

  function repeatsTooMuch(operator: Operator): boolean {
    const recent = sequence.slice(-MAX_SAME_IN_A_ROW)
    return recent.length === MAX_SAME_IN_A_ROW && recent.every((op) => op === operator)
  }

  function extend(): boolean {
    if (sequence.length === count) return true
    const candidates = operators.filter(
      (operator) => (remaining.get(operator) ?? 0) > 0 && !repeatsTooMuch(operator),
    )
    for (const operator of shuffle(candidates, random)) {
      sequence.push(operator)
      remaining.set(operator, (remaining.get(operator) ?? 0) - 1)
      if (extend()) return true
      sequence.pop()
      remaining.set(operator, (remaining.get(operator) ?? 0) + 1)
    }
    return false
  }

  if (!extend()) throw new RangeError(`operatorSequence: 並びを作れません（${level}・${count}問）`)
  return sequence
}

/** 1 問あたりの回答の回数。ボタンが 2 つなら、残る 1 つを押すだけの選び直しはさせない */
export function attemptLimit(level: CalcSignLevelId): number {
  return Math.min(MAX_ATTEMPTS, LEVEL_OPERATORS[level].length - 1)
}

/** count 問の問題を作る。1 回のプレイの中で同じ式は出さない */
export function generateQuestions(
  level: CalcSignLevelId,
  count: number,
  random: RandomFn = Math.random,
): CalcSignQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  // 記号ごとの候補と、そこから取り出した数。前から順に、残りの中からランダムに選んで入れかえる
  // （シャッフルを途中までだけ行う。add-sub と同じ方法）
  const pools = new Map(
    LEVEL_OPERATORS[level].map((operator) => [operator, listEquations(operator)]),
  )
  const pickedCounts = new Map<Operator, number>()
  const usedKeys = new Set<string>()

  function pickUnused(operator: Operator): CalcSignQuestion {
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
      // 足し算・かけ算の左右の入れかえなど、すでに出した式と同じものはとばす
      if (!usedKeys.has(equationKey(chosen))) return chosen
    }
    throw new RangeError(`generateQuestions: 式が足りません（${level}・${operator}・${count}問）`)
  }

  return operatorSequence(level, count, random).map((operator) => {
    const question = pickUnused(operator)
    usedKeys.add(equationKey(question))
    return question
  })
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(
  level: CalcSignLevelId,
  count: number,
  random: RandomFn = Math.random,
): CalcSignQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(level, size, random),
    keyOf: equationKey,
    unique: true,
  })
}

export function isCorrect(question: CalcSignQuestion, choice: Operator): boolean {
  return choice === question.operator
}

/** 回答の判定（attempt は 1 から数えた回数、limit は attemptLimit で決めた回数の上限） */
export function evaluateAttempt(
  question: CalcSignQuestion,
  choice: Operator,
  attempt: number,
  limit: number,
): AttemptOutcome {
  if (isCorrect(question, choice)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < limit ? { kind: 'retry' } : { kind: 'reveal' }
}
