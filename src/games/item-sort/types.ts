export type ItemSortLevelId = 'easy' | 'normal' | 'hard'

export type CategoryId =
  | 'fruit'
  | 'vegetable'
  | 'flower'
  | 'part'
  | 'stationery'
  | 'tableware'
  | 'carpentry'
  | 'cooking'
  | 'cleaning'

export type ItemId =
  | 'apple'
  | 'mandarin'
  | 'grapes'
  | 'peach'
  | 'cherry'
  | 'radish'
  | 'carrot'
  | 'cucumber'
  | 'eggplant'
  | 'pumpkin'
  | 'sakura'
  | 'sunflower'
  | 'morning-glory'
  | 'dandelion'
  | 'screw'
  | 'gear'
  | 'spring'
  | 'pencil'
  | 'eraser'
  | 'ruler'
  | 'brush'
  | 'rice-bowl'
  | 'soup-bowl'
  | 'plate'
  | 'teacup'
  | 'hammer'
  | 'saw'
  | 'screwdriver'
  | 'plane'
  | 'pot'
  | 'kettle'
  | 'cutting-board'
  | 'ladle'
  | 'broom'
  | 'dustpan'
  | 'bucket'
  | 'floor-cloth'

export interface ItemEntry {
  /** ひらがな（5 文字以内） */
  readonly name: string
  readonly category: CategoryId
}

/** やさしいで使う 2 つの物の組 */
export type ItemPair = readonly [ItemId, ItemId]

/** ふつう・むずかしいで使う 3 つの種類の組 */
export type CategorySet = readonly [CategoryId, CategoryId, CategoryId]

/** 貼り紙。やさしいは物の絵と名前、ふつう・むずかしいは種類の名前だけ */
export type BoxTarget =
  | { readonly kind: 'item'; readonly itemId: ItemId }
  | { readonly kind: 'category'; readonly categoryId: CategoryId }

export interface SortBox {
  /** 表示順（0 から） */
  readonly id: number
  readonly target: BoxTarget
  /** 貼り紙の文字 */
  readonly label: string
}

/** 仕分ける品物 1 個。やさしいでは同じ itemId が複数ある */
export interface SortPieceData {
  /** 表示順（0 から） */
  readonly id: number
  readonly itemId: ItemId
  /** 合う箱 */
  readonly boxId: number
}

/** 1 問分のデータ */
export interface ItemSortQuestion {
  readonly boxes: readonly SortBox[]
  readonly pieces: readonly SortPieceData[]
}

export interface SortState {
  /** 箱に入った品物の ID（入れた順） */
  readonly placed: readonly number[]
  readonly selected: number | null
}

/** 品物を箱に入れようとした結果 */
export type PutResult =
  | { readonly kind: 'placed'; readonly state: SortState }
  /** 最後の 1 個が合う箱に入った */
  | { readonly kind: 'cleared'; readonly state: SortState }
  | { readonly kind: 'wrong'; readonly state: SortState }
  /** もう箱に入った品物・存在しない品物や箱。何もしない */
  | { readonly kind: 'ignored' }

export interface LevelSetting {
  readonly pieceCount: number
  /** 1 つの箱に入る品物の数の範囲 */
  readonly minPerBox: number
  readonly maxPerBox: number
}
