import type { PlayRecord } from '@/types/result'

/** 「今日のベスト」に出す記録の数 */
export const DAILY_BEST_COUNT = 3

interface DailyBestEntry {
  readonly record: PlayRecord
  /** 今回の記録 */
  readonly isCurrent: boolean
}

export interface DailyBestResult {
  /** 良い順。DAILY_BEST_COUNT まで */
  readonly entries: readonly DailyBestEntry[]
  /** 今回が、ほかのどの記録よりも良い（同点は含めない） */
  readonly isNewBest: boolean
}

/** くらべてよい記録か（ゲーム・レベル・モード・時間・出題数がぜんぶ同じ） */
function isSameChallenge(a: PlayRecord, b: PlayRecord): boolean {
  const limitOf = ({ timing }: PlayRecord) =>
    'limitSeconds' in timing ? timing.limitSeconds : null
  return (
    a.gameId === b.gameId &&
    a.levelId === b.levelId &&
    a.questionCount === b.questionCount &&
    a.timing.id === b.timing.id &&
    limitOf(a) === limitOf(b)
  )
}

/** 途中でやめた記録と、1 問も正解していない記録は入れない */
function isRankable(record: PlayRecord): boolean {
  return record.timing.id !== 'normal' && !record.quit && record.correct > 0
}

/** 良いほうが先になる順番。正解の多い順、「時間を測る」で同じなら時間の短い順 */
function compareRecords(a: PlayRecord, b: PlayRecord): number {
  const elapsedOf = ({ timing }: PlayRecord) =>
    timing.id === 'measure' ? (timing.elapsedSeconds ?? Infinity) : 0
  if (a.correct !== b.correct) return b.correct - a.correct
  const [elapsedA, elapsedB] = [elapsedOf(a), elapsedOf(b)]
  return elapsedA === elapsedB ? 0 : elapsedA - elapsedB
}

/**
 * 同じ条件でくらべた、今日の良い記録（current は records の中の今回の記録）。
 * くらべる記録が 2 つ以上ないとき・今回が対象にならないときは null
 */
export function getDailyBest(
  records: readonly PlayRecord[],
  current: PlayRecord,
): DailyBestResult | null {
  if (!isRankable(current)) return null
  const rivals = records.filter((record) => isRankable(record) && isSameChallenge(record, current))
  if (rivals.length < 2) return null
  // 並べかえは順番を保つので、同点なら先の記録が上になる
  const sorted = [...rivals].sort(compareRecords)
  return {
    entries: sorted
      .slice(0, DAILY_BEST_COUNT)
      .map((record) => ({ record, isCurrent: record === current })),
    isNewBest: rivals.every((record) => record === current || compareRecords(current, record) < 0),
  }
}
