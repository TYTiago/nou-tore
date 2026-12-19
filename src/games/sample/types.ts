/** 動作確認用サンプルのレベル */
export type SampleLevelId = 'small' | 'large'

/** 1 問分のデータ：target と同じ数字を choices から選ぶ */
export interface SampleQuestion {
  readonly target: number
  readonly choices: readonly number[]
}
