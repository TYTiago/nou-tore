import { describe, expect, it } from 'vitest'
import type { PlayTiming } from '@/types/playMode'
import type { PlayRecord } from '@/types/result'
import { DAILY_BEST_COUNT, getDailyBest } from './dailyBest'

const SPRINT: PlayTiming = { id: 'sprint', limitSeconds: 30 }

function sprint(correct: number, rest: Partial<PlayRecord> = {}): PlayRecord {
  return {
    gameId: 'add-sub',
    gameTitle: '計算',
    levelId: 'easy',
    levelLabel: 'やさしい',
    questionCount: null,
    answered: correct + 1,
    correct,
    quit: false,
    timing: SPRINT,
    ...rest,
  }
}

function measure(correct: number, elapsedSeconds: number): PlayRecord {
  return sprint(correct, {
    questionCount: 10,
    answered: 10,
    timing: { id: 'measure', elapsedSeconds },
  })
}

/** 最後の記録を今回として調べる */
function bestOf(...records: PlayRecord[]) {
  const current = records.at(-1)
  if (!current) throw new Error('記録がありません')
  return getDailyBest(records, current)
}

describe('getDailyBest', () => {
  it('正解の多い順に 3 つまで並べ、今回の記録に印を付ける', () => {
    const [a, b, c, d] = [sprint(3), sprint(7), sprint(5), sprint(6)]
    expect(DAILY_BEST_COUNT).toBe(3)
    expect(bestOf(a, b, c, d)).toEqual({
      entries: [
        { record: b, isCurrent: false },
        { record: d, isCurrent: true },
        { record: c, isCurrent: false },
      ],
      isNewBest: false,
    })
  })

  it('「時間を測る」は、正解の数が同じなら時間の短い順にする', () => {
    const [a, b, c] = [measure(9, 20), measure(10, 85), measure(10, 60)]
    const best = bestOf(a, b, c)
    expect(best?.entries.map((entry) => entry.record)).toEqual([c, b, a])
    expect(best?.isNewBest).toBe(true)
  })

  it('同点は先の記録を上にし、「いちばん」にしない', () => {
    const [a, b] = [sprint(5), sprint(5)]
    expect(bestOf(a, b)).toEqual({
      entries: [
        { record: a, isCurrent: false },
        { record: b, isCurrent: true },
      ],
      isNewBest: false,
    })
  })

  it('今回が 3 つに入らなければ、印のない一覧だけにする', () => {
    const best = bestOf(sprint(9), sprint(8), sprint(7), sprint(1))
    expect(best?.entries.map((entry) => entry.isCurrent)).toEqual([false, false, false])
    expect(best?.isNewBest).toBe(false)
  })

  it('ゲーム・レベル・モード・時間・出題数のどれかがちがう記録とは、くらべない', () => {
    const others: Partial<PlayRecord>[] = [
      { gameId: 'janken' },
      { levelId: 'hard' },
      { timing: { id: 'sprint', limitSeconds: 60 } },
      { timing: { id: 'limit', limitSeconds: 60 }, questionCount: 10 },
    ]
    for (const other of others) expect(bestOf(sprint(9, other), sprint(5))).toBeNull()
    expect(bestOf({ ...measure(5, 10), questionCount: 5 }, measure(5, 10))).toBeNull()
  })

  it('くらべる記録が 1 つだけ・「ふつう」・途中でやめたときは出さない', () => {
    expect(bestOf(sprint(5))).toBeNull()
    const normal = sprint(5, { questionCount: 10, timing: { id: 'normal' } })
    expect(bestOf(normal, { ...normal })).toBeNull()
    expect(bestOf(sprint(5), sprint(4), sprint(3, { quit: true }))).toBeNull()
  })

  it('途中でやめた記録と 0 問の記録は入れない', () => {
    const [a, b] = [sprint(4), sprint(5)]
    const best = bestOf(sprint(9, { quit: true }), sprint(0), a, b)
    expect(best?.entries.map((entry) => entry.record)).toEqual([b, a])
    expect(best?.isNewBest).toBe(true)
  })
})
