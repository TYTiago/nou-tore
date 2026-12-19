import { randomInt, shuffle, type RandomFn } from '@/utils/random'
import type { SampleLevelId, SampleQuestion } from './types'

/** 選択肢の数 */
export const CHOICE_COUNT = 3

/** レベルごとの数字の範囲 */
export const LEVEL_RANGES: Readonly<Record<SampleLevelId, { min: number; max: number }>> = {
  small: { min: 1, max: 9 },
  large: { min: 10, max: 99 },
}

export function toSampleLevel(level: string | null): SampleLevelId {
  return level === 'large' ? 'large' : 'small'
}

function createQuestion(level: SampleLevelId, random: RandomFn): SampleQuestion {
  const { min, max } = LEVEL_RANGES[level]
  const target = randomInt(min, max, random)
  const choices = new Set<number>([target])
  while (choices.size < CHOICE_COUNT) {
    choices.add(randomInt(min, max, random))
  }
  return { target, choices: shuffle([...choices], random) }
}

/** count 問の問題を作る */
export function generateQuestions(
  level: SampleLevelId,
  count: number,
  random: RandomFn = Math.random,
): SampleQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  return Array.from({ length: count }, () => createQuestion(level, random))
}

export function isCorrect(question: SampleQuestion, answer: number): boolean {
  return question.target === answer
}
