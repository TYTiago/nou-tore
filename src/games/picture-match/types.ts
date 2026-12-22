export type PictureMatchLevelId = 'easy' | 'normal' | 'hard'

/** レベルごとの設定 */
export interface PictureMatchLevelSetting {
  /** 絵の種類（組の数）。カードはこの 2 倍 */
  readonly pairs: number
  /** 横向きのときの並び。縦向きでは入れかえる */
  readonly cols: number
  readonly rows: number
}

export interface PictureItem {
  /** 英字の ID（kebab-case） */
  readonly id: string
  /** 画面に出す名前（ひらがな 3 文字まで） */
  readonly name: string
  /** 端末の絵文字フォントで表示する */
  readonly emoji: string
}

export interface MatchCard {
  /** 並び順（0 から） */
  readonly id: number
  readonly item: PictureItem
}

/** 1 問分のデータ */
export interface MatchQuestion {
  readonly cards: readonly MatchCard[]
}

/** めくっている途中の状態 */
export interface MatchState {
  /** 表にしている、まだそろっていないカードの ID（0〜2 まい） */
  readonly open: readonly number[]
  /** そろった絵の ID */
  readonly matched: readonly string[]
}

/** カードをめくった結果 */
export type FlipResult =
  /** めくれないカード（表のカード・2 まい見せている間・存在しない ID） */
  | { readonly kind: 'ignored' }
  /** opened：1 まい目／matched：そろった／cleared：全部そろった／mismatched：ちがう絵 */
  | {
      readonly kind: 'opened' | 'matched' | 'cleared' | 'mismatched'
      readonly state: MatchState
    }

/** カードの見た目 */
export type CardView = 'back' | 'open' | 'matched'
