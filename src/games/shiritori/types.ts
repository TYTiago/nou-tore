/** しりとりの 1 組（問題データ） */
export interface ShiritoriPuzzle {
  /** 前のことば（例：たぬき） */
  readonly previous: string
  /** まん中のことば。ちょうど 3 文字で、2 文字目が正解（例：きつね） */
  readonly word: string
  /** 後ろのことば（例：ねこ） */
  readonly next: string
  /** □ に入れると別のことばができるため、ボタンに出さない文字 */
  readonly excludedLetters: readonly string[]
}

/** 1 問分のデータ */
export interface ShiritoriQuestion extends ShiritoriPuzzle {
  /** 正解の文字（例：つ） */
  readonly answer: string
  /** ボタンに出す文字（表示順。五十音順） */
  readonly letters: readonly string[]
}
