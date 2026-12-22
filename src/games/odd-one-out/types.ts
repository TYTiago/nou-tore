export type OddOneOutLevelId = 'easy' | 'normal' | 'hard'

/** 季節のことばの分類。別の見方で答えが 2 通りになる問題を除くために使う（画面には出さない） */
export type WordKind = 'plant' | 'creature' | 'event' | 'thing'

export interface WordEntry {
  /** ひらがな */
  readonly text: string
  /** 季節のグループだけに付ける */
  readonly kind?: WordKind
}

export type WordGroupId =
  | 'fruit'
  | 'vegetable'
  | 'animal'
  | 'bird'
  | 'fish'
  | 'insect'
  | 'flower'
  | 'kitchen'
  | 'stationery'
  | 'clothes'
  | 'vehicle'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'sea-animal'
  | 'mountain-animal'
  | 'root-vegetable'
  | 'above-ground-vegetable'
  | 'cleaning'
  | 'sewing'

export interface WordGroup {
  /** 画面に出す仲間の名前（例：「くだもの」「はるの もの」） */
  readonly label: string
  readonly words: readonly WordEntry[]
}

/** 組み合わせてよい 2 つのグループ（向きなし） */
export type GroupPair = readonly [WordGroupId, WordGroupId]

/** 出題の型（仲間の側と、正解の側） */
export interface QuestionPattern {
  readonly memberGroup: WordGroupId
  readonly oddGroup: WordGroupId
}

/** 1 問分のデータ */
export interface OddOneOutQuestion extends QuestionPattern {
  /** ボタンに出す 4 つのことば（表示順） */
  readonly choices: readonly string[]
  /** 正解（仲間ではないことば） */
  readonly answer: string
}
