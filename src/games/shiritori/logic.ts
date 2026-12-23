import { createQuestionRun } from '@/utils/questionRun'
import { sample, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import { PLAIN_LETTERS, PUZZLES, VOICED_LETTERS } from './data'
import type { ShiritoriPuzzle, ShiritoriQuestion } from './types'

/** 1 問に出す清音と「ん」の数（6 列 × 2 段） */
export const PLAIN_LETTER_COUNT = 12

/** 1 問に出す濁音の数（6 列 × 1 段） */
export const VOICED_LETTER_COUNT = 6

/** 1 問あたりの回答の回数の上限 */
export const MAX_ATTEMPTS = 2

/** 正解の文字（まん中のことばの 2 文字目） */
export function getAnswer(puzzle: ShiritoriPuzzle): string {
  const [, answer] = [...puzzle.word]
  if (answer === undefined) throw new RangeError(`まん中のことばが短すぎます（${puzzle.word}）`)
  return answer
}

/** 一覧から count 個を選び、一覧の順に並べる。正解が一覧にあれば必ず入れる */
function pickLetters(
  source: readonly string[],
  count: number,
  puzzle: ShiritoriPuzzle,
  random: RandomFn,
): string[] {
  const answer = getAnswer(puzzle)
  const candidates = source.filter(
    (letter) => letter !== answer && !puzzle.excludedLetters.includes(letter),
  )
  const hasAnswer = source.includes(answer)
  const picked = sample(candidates, hasAnswer ? count - 1 : count, random)
  return source.filter((letter) => letter === answer || picked.includes(letter))
}

/**
 * ボタンに出す文字を選び、五十音順（清音 → ん → 濁音）に並べる。別のことばができる文字は入れない。
 * 清音と濁音の数はいつも同じにし、数から正解の見当がつかないようにする
 */
export function createLetters(puzzle: ShiritoriPuzzle, random: RandomFn = Math.random): string[] {
  return [
    ...pickLetters(PLAIN_LETTERS, PLAIN_LETTER_COUNT, puzzle, random),
    ...pickLetters(VOICED_LETTERS, VOICED_LETTER_COUNT, puzzle, random),
  ]
}

/** count 問の問題を作る。1 回のプレイの中で同じ問題は出さない */
export function generateQuestions(
  count: number,
  random: RandomFn = Math.random,
): ShiritoriQuestion[] {
  // 出題数が正しくない・問題の数より多いときは sample が RangeError を投げる
  return sample(PUZZLES, count, random).map((puzzle) => ({
    ...puzzle,
    answer: getAnswer(puzzle),
    letters: createLetters(puzzle, random),
  }))
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(count: number, random: RandomFn = Math.random): ShiritoriQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(size, random),
    keyOf: ({ previous, word, next }) => `${previous}:${word}:${next}`,
    unique: true,
  })
}

export function isCorrect(question: ShiritoriQuestion, letter: string): boolean {
  return letter === question.answer
}

/** 回答の判定（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: ShiritoriQuestion,
  letter: string,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, letter)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
