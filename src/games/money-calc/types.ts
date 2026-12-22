import type { ITEM_NAMES } from './data'

/** 品物の名前（data.ts の一覧のどれか） */
export type ItemName = (typeof ITEM_NAMES)[number]

/** レベル（やさしい／ふつう／むずかしい） */
export type MoneyCalcLevelId = 'easy' | 'normal' | 'hard'

/** 問題の種類（合計／おつり） */
export type MoneyQuestionKind = 'total' | 'change'

/** 値札に出す品物 */
export interface ShopItem {
  /** ひらがなの名前（data.ts の一覧から選ぶ） */
  readonly name: ItemName
  /** 値段（円） */
  readonly price: number
}

/** 1 問分のデータ */
export type MoneyCalcQuestion =
  /** 合計：品物 2 個の値段をたす */
  | {
      readonly kind: 'total'
      readonly items: readonly [ShopItem, ShopItem]
      readonly answer: number
    }
  /** おつり：出したお金から品物 1 個の値段をひく */
  | {
      readonly kind: 'change'
      readonly item: ShopItem
      /** 出したお金（100円 または 1000円） */
      readonly paid: number
      readonly answer: number
    }

/** お札・硬貨の額面（お札は 1000円札だけ。1000円を超える金額は出ないため） */
export type YenDenomination = 1000 | 500 | 100 | 50 | 10 | 5 | 1

/** 金額を分けたときの、1 つの額面の枚数 */
export interface MoneyPieceCount {
  readonly value: YenDenomination
  /** 1 以上 */
  readonly count: number
}

/** レベルごとの金額の決まり */
export interface MoneyLevelRule {
  /** 値段の単位（10 または 1） */
  readonly unit: number
  /** true なら値段の 1円の位を 0 にしない（むずかしい。1円単位の計算にするため） */
  readonly nonRoundPrices: boolean
  /** 合計の問題の、品物 1 個の値段の範囲 */
  readonly totalItemMin: number
  readonly totalItemMax: number
  /** 合計の上限 */
  readonly totalMax: number
  /** おつりの問題の、品物の値段の範囲 */
  readonly changeItemMin: number
  readonly changeItemMax: number
  /** おつりの問題で出すお金 */
  readonly paid: number
}
