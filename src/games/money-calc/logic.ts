import type { AttemptOutcome } from '@/types/game'
import { pickOne, sample, shuffle, type RandomFn } from '@/utils/random'
import { ITEM_NAMES } from './data'
import type {
  ItemName,
  MoneyCalcLevelId,
  MoneyCalcQuestion,
  MoneyLevelRule,
  MoneyPieceCount,
  MoneyQuestionKind,
  ShopItem,
  YenDenomination,
} from './types'

/** 1 問あたりの回答の回数 */
export const MAX_ATTEMPTS = 2

/** こたえ欄に入れられるけた数（答えの最大は 1000） */
export const MAX_ANSWER_DIGITS = 4

/** 合計の問題の品物の数 */
export const TOTAL_ITEM_COUNT = 2

/** 同じ種類が続いてよい数（3 問以上続けない） */
export const MAX_SAME_KIND_RUN = 2

/** 種類の並びを作り直す回数の上限 */
export const MAX_SHUFFLE_TRIES = 50

/** 値段の組を数 1 つに詰めるときの基数（値段は 1000 未満） */
export const PAIR_KEY_BASE = 10000

/** 1円の位を見るための数 */
const ROUND_UNIT = 10

/** レベルごとの金額の決まり */
export const LEVEL_RULES: Readonly<Record<MoneyCalcLevelId, MoneyLevelRule>> = {
  easy: {
    unit: 10,
    nonRoundPrices: false,
    totalItemMin: 10,
    totalItemMax: 90,
    totalMax: 100,
    changeItemMin: 10,
    changeItemMax: 90,
    paid: 100,
  },
  normal: {
    unit: 10,
    nonRoundPrices: false,
    totalItemMin: 100,
    totalItemMax: 900,
    totalMax: 1000,
    changeItemMin: 100,
    changeItemMax: 990,
    paid: 1000,
  },
  hard: {
    unit: 1,
    nonRoundPrices: true,
    totalItemMin: 100,
    totalItemMax: 899,
    totalMax: 1000,
    changeItemMin: 101,
    changeItemMax: 999,
    paid: 1000,
  },
}

export function toMoneyCalcLevel(level: string | null): MoneyCalcLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** min〜max で、単位の倍数の値段を小さい順に返す（nonRoundPrices なら 10 の倍数を除く） */
export function listPrices(min: number, max: number, rule: MoneyLevelRule): number[] {
  const prices: number[] = []
  for (let price = min; price <= max; price++) {
    if (price % rule.unit !== 0) continue
    if (rule.nonRoundPrices && price % ROUND_UNIT === 0) continue
    prices.push(price)
  }
  return prices
}

// むずかしいは組が約 13 万通りあるため、レベルごとに 1 回だけ作って覚えておく（同じ引数なら同じ結果）
const totalPairsCache = new Map<MoneyCalcLevelId, readonly number[]>()

/**
 * 合計の問題の値段の組（low ≦ high、low + high ≦ 合計の上限）を、
 * low * PAIR_KEY_BASE + high の数にして返す
 */
export function listTotalPairs(level: MoneyCalcLevelId): readonly number[] {
  const cached = totalPairsCache.get(level)
  if (cached) return cached
  const rule = LEVEL_RULES[level]
  const prices = listPrices(rule.totalItemMin, rule.totalItemMax, rule)
  const keys: number[] = []
  prices.forEach((low, i) => {
    for (const high of prices.slice(i)) {
      if (low + high > rule.totalMax) break
      keys.push(low * PAIR_KEY_BASE + high)
    }
  })
  totalPairsCache.set(level, keys)
  return keys
}

/** listTotalPairs の数を [low, high] に戻す */
export function decodePair(key: number): readonly [number, number] {
  return [Math.floor(key / PAIR_KEY_BASE), key % PAIR_KEY_BASE]
}

/** おつりの問題の値段の一覧 */
export function listChangePrices(level: MoneyCalcLevelId): number[] {
  const rule = LEVEL_RULES[level]
  return listPrices(rule.changeItemMin, rule.changeItemMax, rule)
}

/** 同じ種類が MAX_SAME_KIND_RUN をこえて続く所があれば true */
export function hasLongRun(kinds: readonly MoneyQuestionKind[]): boolean {
  let run = 0
  return kinds.some((kind, i) => {
    run = i > 0 && kinds[i - 1] === kind ? run + 1 : 1
    return run > MAX_SAME_KIND_RUN
  })
}

/** 合計とおつりを半分ずつ、同じ種類が 3 問以上続かないように並べる */
export function kindSequence(count: number, random: RandomFn = Math.random): MoneyQuestionKind[] {
  const half = Math.floor(count / 2)
  const kinds: MoneyQuestionKind[] = [
    ...Array.from({ length: half }, (): MoneyQuestionKind => 'total'),
    ...Array.from({ length: half }, (): MoneyQuestionKind => 'change'),
  ]
  if (count % 2 === 1) kinds.push(pickOne<MoneyQuestionKind>(['total', 'change'], random))

  for (let i = 0; i < MAX_SHUFFLE_TRIES; i++) {
    const shuffled = shuffle(kinds, random)
    if (!hasLongRun(shuffled)) return shuffled
  }
  // 乱数がいつも同じ値を返すときなど：多いほうから交互に並べる（必ず 3 連続にならない）
  const totals = kinds.filter((kind) => kind === 'total').length
  const first: MoneyQuestionKind = totals >= count - totals ? 'total' : 'change'
  const second: MoneyQuestionKind = first === 'total' ? 'change' : 'total'
  return kinds.map((_, i) => (i % 2 === 0 ? first : second))
}

/** 品物の名前を重ならないように count 個選ぶ */
export function pickItemNames(count: number, random: RandomFn = Math.random): ItemName[] {
  return sample(ITEM_NAMES, count, random)
}

/** 配列の i 番目を取り出す。ないときは RangeError（足りないのに 0 や空の名前で黙って埋めない） */
function itemAt<T>(items: readonly T[], i: number): T {
  const item = items[i]
  if (item === undefined) throw new RangeError(`問題を作る材料が足りません（${i} 番目）`)
  return item
}

function totalQuestion(pairKey: number, random: RandomFn): MoneyCalcQuestion {
  const [low, high] = decodePair(pairKey)
  // 安いほうがいつも左にならないよう、値段の順番もまぜる
  const [first, second] = pickOne([false, true], random) ? [high, low] : [low, high]
  const names = pickItemNames(TOTAL_ITEM_COUNT, random)
  const items: readonly [ShopItem, ShopItem] = [
    { name: itemAt(names, 0), price: first },
    { name: itemAt(names, 1), price: second },
  ]
  return { kind: 'total', items, answer: first + second }
}

function changeQuestion(price: number, paid: number, random: RandomFn): MoneyCalcQuestion {
  const name = itemAt(pickItemNames(1, random), 0)
  return { kind: 'change', item: { name, price }, paid, answer: paid - price }
}

/**
 * 問題を count 問作る。合計とおつりを半分ずつまぜ、
 * 同じ値段の組（合計）・同じ値段（おつり）は 2 回出さない
 */
export function generateQuestions(
  level: MoneyCalcLevelId,
  count: number,
  random: RandomFn = Math.random,
): MoneyCalcQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（count=${count}）`)
  }
  const kinds = kindSequence(count, random)
  const totalCount = kinds.filter((kind) => kind === 'total').length
  const pairKeys = sample(listTotalPairs(level), totalCount, random)
  const changePrices = sample(listChangePrices(level), count - totalCount, random)
  const { paid } = LEVEL_RULES[level]

  let totalIndex = 0
  let changeIndex = 0
  return kinds.map((kind) =>
    kind === 'total'
      ? totalQuestion(itemAt(pairKeys, totalIndex++), random)
      : changeQuestion(itemAt(changePrices, changeIndex++), paid, random),
  )
}

/** 金額の書き方（カンマなし。例：270円・1000円） */
export function formatYen(amount: number): string {
  return `${amount}円`
}

/** お札・硬貨の額面（大きい順） */
export const YEN_DENOMINATIONS = [
  1000, 500, 100, 50, 10, 5, 1,
] as const satisfies readonly YenDenomination[]

/** お札の額面（これより小さいものは硬貨） */
const BILL_MIN = 1000

/** 金額を、いちばん少ない枚数のお札・硬貨に分ける（大きい順。0 枚の額面は含めない） */
export function breakDownYen(amount: number): MoneyPieceCount[] {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError(`金額は 0 以上の整数にしてください: ${amount}`)
  }
  const pieces: MoneyPieceCount[] = []
  let rest = amount
  for (const value of YEN_DENOMINATIONS) {
    const count = Math.floor(rest / value)
    if (count > 0) pieces.push({ value, count })
    rest -= value * count
  }
  return pieces
}

/** 横向きで値札に並べる硬貨の、横の枚数。5 種類以上の値段（むずかしい）は 3 枚にして、2 段に収める */
export const COIN_COLUMNS_FEW = 2
export const COIN_COLUMNS_MANY = 3
const FEW_PIECE_KINDS_MAX = 4

/** 問題に出る金額（値段・出したお金）のうち、お札・硬貨の額面の種類がいちばん多いものの種類の数 */
export function pieceKindsOf(question: MoneyCalcQuestion): number {
  const amounts =
    question.kind === 'total'
      ? question.items.map((item) => item.price)
      : [question.item.price, question.paid]
  return Math.max(...amounts.map((amount) => breakDownYen(amount).length))
}

/**
 * 横向きで、1 問の中のお札・硬貨の絵を横に何枚ずつ並べるか（2 段まで）。
 * 1 問の中で硬貨の大きさをそろえるため、額面の種類がいちばん多い金額に合わせる
 */
export function coinColumnsOf(question: MoneyCalcQuestion): number {
  return pieceKindsOf(question) > FEW_PIECE_KINDS_MAX ? COIN_COLUMNS_MANY : COIN_COLUMNS_FEW
}

/** お札か（硬貨でないか） */
export function isBill(value: YenDenomination): boolean {
  return value >= BILL_MIN
}

/** お札・硬貨の名前（例：1000円札・500円玉） */
export function pieceName(value: YenDenomination): string {
  return isBill(value) ? `${value}円札` : `${value}円玉`
}

/** 読み上げ用の、お札・硬貨の枚数（例：100円玉 1まい、10円玉 2まい） */
export function formatPieces(pieces: readonly MoneyPieceCount[]): string {
  return pieces.map((piece) => `${pieceName(piece.value)} ${piece.count}まい`).join('、')
}

/** 2 回目も不正解のときに見せる式（例：120円 ＋ 150円 ＝ 270円／1000円 − 230円 ＝ 770円） */
export function formatFormula(question: MoneyCalcQuestion): string {
  const answer = formatYen(question.answer)
  if (question.kind === 'total') {
    const [a, b] = question.items
    return `${formatYen(a.price)} ＋ ${formatYen(b.price)} ＝ ${answer}`
  }
  return `${formatYen(question.paid)} − ${formatYen(question.item.price)} ＝ ${answer}`
}

/** 問題の種類ごとの指示文 */
export function instructionOf(question: MoneyCalcQuestion): string {
  return question.kind === 'total' ? 'あわせて いくら ですか？' : 'おつりは いくら ですか？'
}

export function isCorrect(question: MoneyCalcQuestion, input: number): boolean {
  return input === question.answer
}

/** 1 回分の回答を判定する（MAX_ATTEMPTS 回まで答えられる） */
export function evaluateAttempt(
  question: MoneyCalcQuestion,
  input: number,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, input)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
