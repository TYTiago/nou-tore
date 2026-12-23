import { createQuestionRun } from '@/utils/questionRun'
import { pickOne, sample, shuffle, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import { LEVEL_PAIRS, WORD_GROUPS } from './data'
import type {
  OddOneOutLevelId,
  OddOneOutQuestion,
  QuestionPattern,
  WordEntry,
  WordGroup,
} from './types'

/** 1 問に出す仲間のことばの数（これに正解の 1 つを足す） */
export const MEMBER_COUNT = 3

/** 1 問あたりの回答の回数の上限 */
export const MAX_ATTEMPTS = 2

/** 正解が同じ位置に続いてよい数（3 問続けない） */
export const MAX_SAME_POSITION_IN_A_ROW = 2

/** いちばん長いことばの文字数。画面の文字の大きさの計算に使う */
export const MAX_WORD_LENGTH = 7

export function toOddOneOutLevel(level: string | null): OddOneOutLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** レベルで出せる型。1 つの組につき、どちらを仲間の側にするかで 2 通り */
export function listPatterns(level: OddOneOutLevelId): QuestionPattern[] {
  return LEVEL_PAIRS[level].flatMap(([a, b]) => [
    { memberGroup: a, oddGroup: b },
    { memberGroup: b, oddGroup: a },
  ])
}

/**
 * 分類（kind）で見ると、別のことばが仲間はずれになるか。
 * 例：さくら・たんぽぽ・ひなまつり＋ひまわり（季節なら ひまわり、植物かどうかなら ひなまつり）
 */
export function hasAnotherAnswer(members: readonly WordEntry[], odd: WordEntry): boolean {
  if (odd.kind === undefined) return false
  return members.filter((member) => member.kind !== odd.kind).length === 1
}

/** グループから仲間の 3 つを選ぶ組をすべて挙げる。別の答えができる組は除く */
export function listMemberSets(group: WordGroup, odd: WordEntry): WordEntry[][] {
  const combinations = group.words.reduce<WordEntry[][]>(
    (sets, word) => [
      ...sets,
      ...sets.filter((set) => set.length < MEMBER_COUNT).map((set) => [...set, word]),
    ],
    [[]],
  )
  return combinations.filter((set) => set.length === MEMBER_COUNT && !hasAnotherAnswer(set, odd))
}

/** 正解の位置を選ぶ。同じ位置が MAX_SAME_POSITION_IN_A_ROW をこえて続かないようにする */
function pickPosition(previous: readonly number[], random: RandomFn): number {
  const recent = previous.slice(-MAX_SAME_POSITION_IN_A_ROW)
  const positions = Array.from({ length: MEMBER_COUNT + 1 }, (_, position) => position)
  return pickOne(
    positions.filter(
      (position) =>
        recent.length < MAX_SAME_POSITION_IN_A_ROW || recent.some((other) => other !== position),
    ),
    random,
  )
}

/** count 問の問題を作る。1 回のプレイの中で、同じ型・同じ正解のことばは出さない */
export function generateQuestions(
  level: OddOneOutLevelId,
  count: number,
  random: RandomFn = Math.random,
): OddOneOutQuestion[] {
  // 出題数が正しくない・型の数より多いときは sample が RangeError を投げる
  const patterns = sample(listPatterns(level), count, random)
  const usedAnswers = new Set<string>()
  const positions: number[] = []

  return patterns.map((pattern) => {
    // 1 つのグループが正解の側になる回数は語数より少ないので、候補はなくならない（data.ts の組み合わせによる）
    const odd = pickOne(
      WORD_GROUPS[pattern.oddGroup].words.filter(({ text }) => !usedAnswers.has(text)),
      random,
    )
    const members = pickOne(listMemberSets(WORD_GROUPS[pattern.memberGroup], odd), random)
    const position = pickPosition(positions, random)
    usedAnswers.add(odd.text)
    positions.push(position)

    const choices = shuffle(members, random).map(({ text }) => text)
    choices.splice(position, 0, odd.text)
    return { ...pattern, choices, answer: odd.text }
  })
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(
  level: OddOneOutLevelId,
  count: number,
  random: RandomFn = Math.random,
): OddOneOutQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(level, size, random),
    keyOf: ({ memberGroup, oddGroup }) => `${memberGroup}:${oddGroup}`,
    unique: true,
  })
}

export function isCorrect(question: OddOneOutQuestion, choice: string): boolean {
  return choice === question.answer
}

/** 回答の判定（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: OddOneOutQuestion,
  choice: string,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, choice)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
