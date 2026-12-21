/** 時刻（12 時間制・5分きざみ） */
export interface ClockTime {
  /** 1〜12 */
  readonly hour: number
  /** 0〜55（5 の倍数） */
  readonly minute: number
}

/** 1 問分のデータ */
export interface ClockReadingQuestion {
  /** 時計の絵に出す時刻（正解） */
  readonly time: ClockTime
  /** 選択肢 3 つ（正解を含む。時刻の早い順） */
  readonly choices: readonly ClockTime[]
}
