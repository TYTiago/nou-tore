import type { Rect } from '@/utils/pointer'

export type BalanceLevelId = 'easy' | 'normal' | 'hard'

export type BalanceSide = 'left' | 'right'

export interface BalanceItem {
  /** 英字の ID（kebab-case） */
  readonly id: string
  /** 画面に出す名前（ひらがな） */
  readonly name: string
  /** 端末の絵文字フォントで表示する */
  readonly emoji: string
  /** おおよその重さ（g）。くらべるためだけに使い、画面には出さない */
  readonly weight: number
  /** 種類によって重さが大きくちがう物（いぬ）。むずかしいでは使わない */
  readonly variable?: boolean
}

/** 組み合わせ（重いほう・軽いほう） */
export interface BalancePair {
  readonly heavier: BalanceItem
  readonly lighter: BalanceItem
}

/** 1 問分のデータ */
export interface BalanceQuestion extends BalancePair {
  /** 置き場の並び（左から） */
  readonly tray: readonly [BalanceItem, BalanceItem]
}

/** 盤の状態。物は ID で持つ */
export interface BalanceState {
  readonly pans: Readonly<Record<BalanceSide, string | null>>
  readonly selected: string | null
}

/** 皿の置く場所の、画面上の位置 */
export interface PanPlace {
  readonly side: BalanceSide
  readonly rect: Rect
}
