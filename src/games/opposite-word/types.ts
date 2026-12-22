export type OppositeWordLevelId = 'easy' | 'normal' | 'hard'

export interface WordEntry {
  /** 画面に出す書き方（漢字と送りがな。例：「寒い」。漢字のないことばはひらがなだけ） */
  readonly text: string
  /** 読み（ひらがな。例：「さむい」） */
  readonly reading: string
}

/** 反対ことばの組と、まちがいの選択肢 */
export interface OppositePair {
  /** 反対の 2 語。一方の向きだけで出すレベルでは [問題, 正解] の順 */
  readonly words: readonly [WordEntry, WordEntry]
  /** どちらの語の反対とも取れないことば */
  readonly distractors: readonly [WordEntry, WordEntry]
}

export interface OppositeWordLevel {
  readonly pairs: readonly OppositePair[]
  /** 両方の向きで出すか（「寒い → 暑い」と「暑い → 寒い」） */
  readonly reversible: boolean
}

/** 1 問分のデータ */
export interface OppositeWordQuestion {
  readonly prompt: WordEntry
  readonly answer: WordEntry
  /** ボタンに出す 3 つのことば（表示順） */
  readonly choices: readonly WordEntry[]
}

/** ふりがなを付けるために分けたことば（例：寒・さむ・い） */
export interface FuriganaParts {
  readonly base: string
  readonly ruby: string
  readonly okurigana: string
}
