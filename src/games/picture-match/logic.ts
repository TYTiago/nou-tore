import { shuffle, type RandomFn } from '@/utils/random'
import { LEVEL_SETTINGS } from './constants'
import { CONFLICTING_PAIRS, PICTURE_ITEMS } from './data'
import type {
  CardView,
  FlipResult,
  MatchQuestion,
  MatchState,
  PictureItem,
  PictureMatchLevelId,
} from './types'

/** 1 組のカードの枚数（同時に表にできる枚数でもある） */
const CARDS_PER_PAIR = 2

const LEVEL_IDS: readonly PictureMatchLevelId[] = ['easy', 'normal', 'hard']

/** 正しくないレベルは「やさしい」にする */
export function toPictureMatchLevel(level: string | null): PictureMatchLevelId {
  return LEVEL_IDS.find((id) => id === level) ?? 'easy'
}

/** 見まちがえやすいので一緒に出さない組か（順番は問わない） */
export function isConflicting(a: string, b: string): boolean {
  return CONFLICTING_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

/** excludedIds の絵を使わず、見まちがえやすい絵が一緒にならないように count 個選ぶ */
export function pickItems(
  count: number,
  excludedIds: readonly string[],
  random: RandomFn = Math.random,
): PictureItem[] {
  const picked: PictureItem[] = []
  const candidates = PICTURE_ITEMS.filter((item) => !excludedIds.includes(item.id))
  for (const item of shuffle(candidates, random)) {
    if (picked.length >= count) break
    if (!picked.some((other) => isConflicting(other.id, item.id))) picked.push(item)
  }
  if (picked.length < count) throw new RangeError(`pickItems: 絵が足りません（count=${count}）`)
  return picked
}

export function generateQuestions(
  level: PictureMatchLevelId,
  count: number,
  random: RandomFn = Math.random,
): MatchQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  const { pairs } = LEVEL_SETTINGS[level]
  const questions: MatchQuestion[] = []
  // 前の問題でおぼえた場所と混ざらないよう、続く 2 問では同じ絵を使わない
  let previousIds: readonly string[] = []
  for (let i = 0; i < count; i++) {
    const items = pickItems(pairs, previousIds, random)
    questions.push({
      cards: shuffle([...items, ...items], random).map((item, id) => ({ id, item })),
    })
    previousIds = items.map((item) => item.id)
  }
  return questions
}

/** 全部が裏の状態 */
export function initialState(): MatchState {
  return { open: [], matched: [] }
}

export function flipCard(question: MatchQuestion, state: MatchState, cardId: number): FlipResult {
  const card = question.cards.find(({ id }) => id === cardId)
  if (
    !card ||
    state.open.length >= CARDS_PER_PAIR ||
    state.open.includes(cardId) ||
    state.matched.includes(card.item.id)
  ) {
    return { kind: 'ignored' }
  }

  const open = [...state.open, cardId]
  const first = question.cards.find(({ id }) => id === state.open[0])
  if (!first) return { kind: 'opened', state: { ...state, open } }
  if (first.item.id !== card.item.id) return { kind: 'mismatched', state: { ...state, open } }

  const matched = [...state.matched, card.item.id]
  const cleared = matched.length * CARDS_PER_PAIR >= question.cards.length
  return { kind: cleared ? 'cleared' : 'matched', state: { open: [], matched } }
}

/** そろっていないカードを裏に戻す */
export function closeOpenCards(state: MatchState): MatchState {
  return { ...state, open: [] }
}

/** カードごとの見た目（question.cards と同じ順） */
export function cardViews(question: MatchQuestion, state: MatchState): CardView[] {
  return question.cards.map(({ id, item }) => {
    if (state.matched.includes(item.id)) return 'matched'
    return state.open.includes(id) ? 'open' : 'back'
  })
}
