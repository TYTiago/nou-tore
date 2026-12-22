import type { Point } from '@/utils/pointer'

export type SpotLevelId = 'easy' | 'normal' | 'hard'

/** 絵の中の位置（絵の幅・高さに対する割合 0〜1。左上が 0,0） */
export type RelativePoint = Point

/** 絵の中の長方形（割合 0〜1） */
export interface RelativeRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** ちがい 1 つ */
export interface SpotDifference {
  /** 組の中で重ならない ID（例：'cat'） */
  readonly id: string
  /** どこが何にちがうか（画面には出さない。データの確認とテストの失敗の表示に使う） */
  readonly label: string
  /** ちがう物を囲む長方形（○ の印はこれを囲む。当たりの範囲はこれを広げて作る） */
  readonly area: RelativeRect
}

/** 絵の組 1 つ（1 問） */
export interface SpotPuzzle {
  /** 例：'easy-1'（レベルと元の画像の番号） */
  readonly id: string
  readonly level: SpotLevelId
  /** 場面（例：'和室でお茶とおだんご'）。絵の代わりの文（alt）に使う */
  readonly scene: string
  /** 画像のパス（BASE_URL からの相対。例：'img/spot-the-difference/easy/1-a.webp'） */
  readonly imageA: string
  readonly imageB: string
  /** 切り出した画像の大きさ（px。A・B 同じ）。縦横の比に使う */
  readonly width: number
  readonly height: number
  readonly differences: readonly SpotDifference[]
}

/** 絵をタップした結果 */
export type SpotTapResult =
  /** ちがいではない所（何も起きない） */
  | { readonly kind: 'miss' }
  /** もう見つけたちがい（何も起きない） */
  | { readonly kind: 'already'; readonly id: string }
  /** 新しく見つけた。cleared：これでぜんぶ見つけた */
  | {
      readonly kind: 'found'
      readonly id: string
      readonly foundIds: readonly string[]
      readonly cleared: boolean
    }
