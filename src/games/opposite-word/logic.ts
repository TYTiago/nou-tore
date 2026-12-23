import type { AttemptOutcome } from '@/types/game'
import { createQuestionRun } from '@/utils/questionRun'
import { pickOne, sample, shuffle, type RandomFn } from '@/utils/random'
import { OPPOSITE_WORD_LEVELS } from './data'
import type { FuriganaParts, OppositeWordLevelId, OppositeWordQuestion, WordEntry } from './types'

/** 選択肢の数（正解 1 つ ＋ まちがい 2 つ） */
export const CHOICE_COUNT = 3

/** 1 問あたりの回答の回数の上限 */
export const MAX_ATTEMPTS = 2

/** 正解が同じ位置に続いてよい数（3 問続けない） */
export const MAX_SAME_POSITION_IN_A_ROW = 2

export function toOppositeWordLevel(level: string | null): OppositeWordLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** 漢字・ふりがな・送りがなに分ける（「寒い（さむい）」→ 寒・さむ・い）。漢字がなければ、すべて送りがなにする */
export function splitFurigana({ text, reading }: WordEntry): FuriganaParts {
  const base = text.replace(/[ぁ-ゖ]+$/u, '')
  const okurigana = text.slice(base.length)
  return { base, ruby: reading.slice(0, reading.length - okurigana.length), okurigana }
}

/** 正解の位置を選ぶ。同じ位置が MAX_SAME_POSITION_IN_A_ROW をこえて続かないようにする */
function pickPosition(previous: readonly number[], random: RandomFn): number {
  const recent = previous.slice(-MAX_SAME_POSITION_IN_A_ROW)
  const positions = Array.from({ length: CHOICE_COUNT }, (_, position) => position)
  return pickOne(
    positions.filter(
      (position) =>
        recent.length < MAX_SAME_POSITION_IN_A_ROW || recent.some((other) => other !== position),
    ),
    random,
  )
}

/** count 問の問題を作る。1 回のプレイの中で、同じ組は出さない（向きがちがっても同じ組と数える） */
export function generateQuestions(
  level: OppositeWordLevelId,
  count: number,
  random: RandomFn = Math.random,
): OppositeWordQuestion[] {
  const { pairs, reversible } = OPPOSITE_WORD_LEVELS[level]
  const positions: number[] = []

  // 出題数が正しくない・組の数より多いときは sample が RangeError を投げる
  return sample(pairs, count, random).map(({ words, distractors }) => {
    const [first, second] = words
    const reversed = reversible && pickOne([true, false], random)
    const prompt = reversed ? second : first
    const answer = reversed ? first : second
    const position = pickPosition(positions, random)
    positions.push(position)

    const choices = shuffle(distractors, random)
    choices.splice(position, 0, answer)
    return { prompt, answer, choices }
  })
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(
  level: OppositeWordLevelId,
  count: number,
  random: RandomFn = Math.random,
): OppositeWordQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(level, size, random),
    keyOf: ({ prompt, answer }) => [prompt.text, answer.text].sort().join(':'),
    unique: true,
  })
}

/** 読みではなく書き方でくらべる（「暑い」「熱い」「厚い」は読みが同じため） */
export function isCorrect(question: OppositeWordQuestion, choice: WordEntry): boolean {
  return choice.text === question.answer.text
}

/** 回答の判定（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: OppositeWordQuestion,
  choice: WordEntry,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, choice)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
