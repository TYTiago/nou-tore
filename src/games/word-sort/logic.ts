import { findNearestTarget, type Point, type Rect } from '@/utils/pointer'
import { shuffle, type RandomFn } from '@/utils/random'
import { WORDS } from './data'
import type {
  AttemptOutcome,
  BoardState,
  Card,
  CardId,
  DropTarget,
  WordCategory,
  WordEntry,
  WordSortLevelId,
  WordSortQuestion,
} from './types'

/** レベルごとのカード枚数 */
export const LEVEL_CARD_COUNTS: Readonly<Record<WordSortLevelId, number>> = {
  three: 3,
  four: 4,
  five: 5,
}

/** 種類のヒントの表示名 */
export const CATEGORY_LABELS: Readonly<Record<WordCategory, string>> = {
  food: 'たべもの',
  season: 'きせつ・ぎょうじ',
  daily: 'せいかつ用品',
  nature: 'どうぶつ・しぜん',
}

/** 1 問あたりのこたえあわせの回数 */
export const MAX_ATTEMPTS = 2

/** 前の文字とくっつけて 1 枚にする小さい字（「っ」は 1 枚にするので含めない） */
export const SMALL_KANA = 'ゃゅょぁぃぅぇぉゎ'

/** シャッフルしても正しい順になってしまうときに、やり直す回数の上限 */
const MAX_SHUFFLE_TRIES = 20

export function toWordSortLevel(level: string | null): WordSortLevelId {
  return level === 'four' || level === 'five' ? level : 'three'
}

/** 単語をカードの文字に分ける（例：ぎょうざ → ぎょ｜う｜ざ、なっとう → な｜っ｜と｜う） */
export function splitIntoCards(word: string): string[] {
  const cards: string[] = []
  for (const char of word) {
    const previous = cards.at(-1)
    if (previous !== undefined && SMALL_KANA.includes(char)) {
      cards[cards.length - 1] = previous + char
    } else {
      cards.push(char)
    }
  }
  return cards
}

/** レベル（カード枚数）に合う単語 */
export function wordsForLevel(
  level: WordSortLevelId,
  words: readonly WordEntry[] = WORDS,
): WordEntry[] {
  return words.filter((w) => splitIntoCards(w.word).length === LEVEL_CARD_COUNTS[level])
}

/** カード ID の並びを文字列にする（存在しない ID・空のマスはとばす） */
function textOf(cards: readonly Card[], ids: readonly (CardId | null)[]): string {
  return ids.map((id) => cards.find((card) => card.id === id)?.text ?? '').join('')
}

/** 1 問分のデータを作る。カード置き場の並びは、正しい順にならないようにバラバラにする */
export function createQuestion(entry: WordEntry, random: RandomFn = Math.random): WordSortQuestion {
  const texts = splitIntoCards(entry.word)
  if (new Set(texts).size < 2) {
    throw new RangeError(`createQuestion: バラバラにできない単語です（${entry.word}）`)
  }
  const cards: Card[] = texts.map((text, id) => ({ id, text }))
  const ids = cards.map((card) => card.id)

  let poolOrder = shuffle(ids, random)
  for (let i = 1; i < MAX_SHUFFLE_TRIES && textOf(cards, poolOrder) === entry.word; i++) {
    poolOrder = shuffle(ids, random)
  }
  if (textOf(cards, poolOrder) === entry.word) {
    // それでも正しい順のときは 1 枚ずらす（カードが 2 種類以上あるので、必ず違う並びになる）
    poolOrder = [...poolOrder.slice(1), ...poolOrder.slice(0, 1)]
  }
  return { word: entry.word, category: entry.category, cards, poolOrder }
}

/** レベルの単語から、重複なしで count 問を作る */
export function generateQuestions(
  level: WordSortLevelId,
  count: number,
  random: RandomFn = Math.random,
  words: readonly WordEntry[] = WORDS,
): WordSortQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  const candidates = wordsForLevel(level, words)
  if (count > candidates.length) {
    throw new RangeError(
      `generateQuestions: 単語が足りません（${level}：${candidates.length}語、出題数：${count}）`,
    )
  }
  return shuffle(candidates, random)
    .slice(0, count)
    .map((entry) => createQuestion(entry, random))
}

export function createEmptyBoard(question: WordSortQuestion): BoardState {
  return { slots: question.cards.map(() => null), selected: null }
}

/** カード ID は 0 からカード枚数未満の連番（createQuestion で付ける） */
function isValidCardId(board: BoardState, cardId: CardId): boolean {
  return Number.isInteger(cardId) && cardId >= 0 && cardId < board.slots.length
}

function isValidSlotIndex(board: BoardState, slotIndex: number): boolean {
  return Number.isInteger(slotIndex) && slotIndex >= 0 && slotIndex < board.slots.length
}

/** マスに入っていなければ（カード置き場にあれば）true */
export function isInPool(board: BoardState, cardId: CardId): boolean {
  return !board.slots.includes(cardId)
}

/** カード置き場のカードを選ぶ。選んでいるカードをもう一度選ぶと、選ぶのをやめる */
export function toggleSelect(board: BoardState, cardId: CardId): BoardState {
  if (!isValidCardId(board, cardId) || !isInPool(board, cardId)) return board
  return { ...board, selected: board.selected === cardId ? null : cardId }
}

/**
 * カードをマスに入れる。カードが別のマスにあればそこから外す。
 * 入れる先に別のカードがあれば、そのカードはカード置き場に戻る。
 */
export function placeCard(board: BoardState, cardId: CardId, slotIndex: number): BoardState {
  if (!isValidCardId(board, cardId) || !isValidSlotIndex(board, slotIndex)) return board
  const slots = board.slots.map((id, index): CardId | null => {
    if (index === slotIndex) return cardId
    return id === cardId ? null : id
  })
  return { slots, selected: null }
}

/** マスからカードを外して、カード置き場の定位置に戻す */
export function returnToPool(board: BoardState, cardId: CardId): BoardState {
  return { slots: board.slots.map((id) => (id === cardId ? null : id)), selected: null }
}

/** カードを置ける場所（マス、またはカード置き場の枠）と、その画面上の枠 */
export interface DropPlace {
  readonly target: DropTarget
  readonly rect: Rect
}

/**
 * カードを離した位置から、置き場所を決める。
 * マスとカード置き場の枠のうち、離した位置が中にある枠、なければ中心が maxDistance 以内で最も近い枠。
 * カード置き場の枠も候補に入れるので、元の場所の近くで離せばカード置き場に戻る。どこにも近くなければカード置き場。
 */
export function resolveDropTarget(
  point: Point,
  places: readonly DropPlace[],
  maxDistance: number,
): DropTarget {
  const targets = places.map((place) => ({ key: place.target, rect: place.rect }))
  return findNearestTarget(point, targets, maxDistance) ?? { kind: 'pool' }
}

/** カードを離したときの操作 */
export function applyDrop(board: BoardState, cardId: CardId, target: DropTarget): BoardState {
  return target.kind === 'slot'
    ? placeCard(board, cardId, target.index)
    : returnToPool(board, cardId)
}

export function isBoardFull(board: BoardState): boolean {
  return board.slots.every((id) => id !== null)
}

/** マスの文字をつなげた文字列（空のマスはとばす） */
export function boardText(question: WordSortQuestion, board: BoardState): string {
  return textOf(question.cards, board.slots)
}

/** すべてのマスが埋まり、文字列が単語と一致すれば正解（同じ文字のカードはどちらでもよい） */
export function isCorrect(question: WordSortQuestion, board: BoardState): boolean {
  return isBoardFull(board) && boardText(question, board) === question.word
}

/** こたえあわせ（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: WordSortQuestion,
  board: BoardState,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, board)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}

/** 正しい順にカードが入った盤面（最後のこたえあわせも不正解のときに表示する） */
export function createRevealedBoard(question: WordSortQuestion): BoardState {
  return { slots: question.cards.map((card) => card.id), selected: null }
}
