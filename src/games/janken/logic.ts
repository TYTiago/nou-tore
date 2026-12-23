import type { AttemptOutcome } from '@/types/game'
import { createQuestionRun } from '@/utils/questionRun'
import { shuffle, type RandomFn } from '@/utils/random'
import { BEATS, GOALS, HANDS, INSTRUCTION_PARTS, MAX_ATTEMPTS } from './constants'
import type { Hand, JankenGoal, JankenQuestion, JankenResult } from './types'

/** 自分の手 mine から見た、相手の手 opponent との勝ち負け */
export function judge(mine: Hand, opponent: Hand): JankenResult {
  if (mine === opponent) return 'draw'
  return BEATS[mine] === opponent ? 'win' : 'lose'
}

/** 相手の手に対して、指示どおりの結果になるただ 1 つの手 */
export function answerFor(opponent: Hand, goal: JankenGoal): Hand {
  switch (goal) {
    case 'draw':
      return opponent
    case 'lose':
      // 相手の手が勝つ手
      return BEATS[opponent]
    case 'win':
      // 3 すくみなので、「相手の手が勝つ手」が勝つ手が、相手の手に勝つ
      return BEATS[BEATS[opponent]]
  }
}

/** 指示文（文字列。読み上げや、強調できない場所で使う） */
export function instructionText(goal: JankenGoal): string {
  const { before, emphasis, after } = INSTRUCTION_PARTS[goal]
  return `${before}${emphasis}${after}`
}

/** 相手の手 3 × 指示 3 の 9 通り */
const ALL_PAIRS: readonly JankenQuestion[] = HANDS.flatMap((opponent) =>
  GOALS.map((goal) => ({ opponent, goal, answer: answerFor(opponent, goal) })),
)

/**
 * かたよりの上限。kinds 種類を count 問に分けるとき、どの種類も ceil(count / kinds) 回までで、
 * その回数に届いてよいのは「余りの数」の種類まで（割り切れるなら全種類）。
 * こうすると、出る回数の差はどの種類どうしでも 1 以内になる（10 問・3 種類なら 4・3・3）
 */
function balanceLimit(count: number, kinds: number): { max: number; maxKinds: number } {
  return { max: Math.ceil(count / kinds), maxKinds: count % kinds === 0 ? kinds : count % kinds }
}

/** counts に key を 1 つ足しても、かたよりの上限をこえないか */
function canAdd<K>(
  counts: ReadonlyMap<K, number>,
  key: K,
  limit: { max: number; maxKinds: number },
) {
  const next = (counts.get(key) ?? 0) + 1
  if (next < limit.max) return true
  if (next > limit.max) return false
  // ちょうど上限に届く：すでに上限に届いている種類の数が、maxKinds 未満なら足せる
  const atMax = [...counts.values()].filter((n) => n >= limit.max).length
  return atMax < limit.maxKinds
}

function increment<K>(counts: Map<K, number>, key: K, by: number): void {
  counts.set(key, (counts.get(key) ?? 0) + by)
}

/**
 * 前から 1 問ずつ、条件を満たす組み合わせを、シャッフルした順に試す（行き詰まったら 1 つ前に戻る）。
 * 9 通り × 最大 15 問と小さいので、条件を満たす並びがあれば必ず見つかる（乱数が固定値でも止まらない）。
 * - 相手の手・指示はそれぞれかたよらない（balanceLimit）
 * - 同じ問題が続かない
 * - checkAnswer のとき、正解の手が続けて同じにならない
 */
function searchSequence(
  count: number,
  checkAnswer: boolean,
  random: RandomFn,
): JankenQuestion[] | null {
  const handLimit = balanceLimit(count, HANDS.length)
  const goalLimit = balanceLimit(count, GOALS.length)
  const opponentCounts = new Map<Hand, number>()
  const goalCounts = new Map<JankenGoal, number>()
  const questions: JankenQuestion[] = []

  function extend(): boolean {
    if (questions.length === count) return true
    const previous = questions.at(-1)
    const candidates = ALL_PAIRS.filter(
      (pair) =>
        canAdd(opponentCounts, pair.opponent, handLimit) &&
        canAdd(goalCounts, pair.goal, goalLimit) &&
        !(previous && previous.opponent === pair.opponent && previous.goal === pair.goal) &&
        !(checkAnswer && previous && previous.answer === pair.answer),
    )
    for (const pair of shuffle(candidates, random)) {
      questions.push(pair)
      increment(opponentCounts, pair.opponent, 1)
      increment(goalCounts, pair.goal, 1)
      if (extend()) return true
      questions.pop()
      increment(opponentCounts, pair.opponent, -1)
      increment(goalCounts, pair.goal, -1)
    }
    return false
  }

  return extend() ? questions : null
}

/** count 問を作る。相手の手・指示がかたよらず、同じ問題・同じ正解の手が続かない */
export function generateQuestions(count: number, random: RandomFn = Math.random): JankenQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  // 万一、正解の手が続かない並びがなければ、その条件だけを外して作る
  const questions = searchSequence(count, true, random) ?? searchSequence(count, false, random)
  if (!questions) throw new RangeError(`generateQuestions: 問題を作れません（${count}問）`)
  return questions
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない（9 通りしかないので、15 問までと同じく、くり返しはする） */
export function generateRun(count: number, random: RandomFn = Math.random): JankenQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(size, random),
    keyOf: ({ opponent, goal }) => `${opponent}:${goal}`,
    unique: false,
  })
}

export function isCorrect(question: JankenQuestion, hand: Hand): boolean {
  return hand === question.answer
}

/** 回答の判定（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: JankenQuestion,
  hand: Hand,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, hand)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
