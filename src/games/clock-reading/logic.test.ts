import { describe, expect, it } from 'vitest'
import { getQuestionCounts } from '@/games/playSettings'
import { createSeededRandom, type RandomFn } from '@/utils/random'
import type { ClockReadingQuestion, ClockTime } from './types'
import {
  CHOICE_COUNT,
  FALLBACK_OFFSETS,
  MAX_ATTEMPTS,
  createChoices,
  evaluateAttempt,
  formatTime,
  generateQuestions,
  generateRun,
  hourHandAngle,
  isClockTime,
  isCorrect,
  isSameTime,
  listTimes,
  minuteHandAngle,
  offsetTime,
  pickDistractors,
  readingMistakes,
  shiftHour,
  timeOrder,
} from './logic'
import { clockReadingGame } from './index'

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)
/** 144 通りすべてを調べるときのシード（時刻 × シードで回数が多くなるため少なめ） */
const FEW_SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
/** 乱数の端の値（最小・最大）を返す関数 */
const EDGE_RANDOMS: readonly RandomFn[] = [() => 0, () => 0.9999999]
const COUNTS = [0, 1, 5, 10, 15, 144]
const TOTAL_TIMES = 144

const t = (hour: number, minute: number): ClockTime => ({ hour, minute })
const key = (time: ClockTime) => `${time.hour}:${time.minute}`
const containsTime = (times: readonly ClockTime[], time: ClockTime) =>
  times.some((x) => isSameTime(x, time))

/** 「時」を 1 つずらした時刻（ほかの関数を使わずに計算する） */
const hourPlus = (time: ClockTime) => t((time.hour % 12) + 1, time.minute)
const hourMinus = (time: ClockTime) => t(((time.hour + 10) % 12) + 1, time.minute)

/** 選択肢が満たすべき条件（createChoices・generateQuestions で共通）。満たしていない条件を返す */
function choiceProblems(time: ClockTime, choices: readonly ClockTime[]): string[] {
  const problems: string[] = []
  const at = `${key(time)}（${choices.map(key).join(' ')}）`
  if (choices.length !== CHOICE_COUNT) problems.push(`${at}：数が ${CHOICE_COUNT} でない`)
  if (choices.filter((c) => isSameTime(c, time)).length !== 1) {
    problems.push(`${at}：正解が 1 つだけではない`)
  }
  if (new Set(choices.map(key)).size !== choices.length) problems.push(`${at}：重複がある`)
  if (!choices.every(isClockTime)) problems.push(`${at}：5分きざみの時刻でないものがある`)
  const orders = choices.map(timeOrder)
  if (orders.some((order, i) => i > 0 && order < (orders[i - 1] ?? order))) {
    problems.push(`${at}：早い順でない`)
  }
  // 時を +1 したものと −1 したものが両方入ると、正解が必ずまん中になる
  if (containsTime(choices, hourPlus(time)) && containsTime(choices, hourMinus(time))) {
    problems.push(`${at}：時の ±1 が両方ある`)
  }
  return problems
}

describe('isClockTime', () => {
  it('1時〜12時55分の 5分きざみは範囲内', () => {
    expect(isClockTime(t(1, 0))).toBe(true)
    expect(isClockTime(t(12, 55))).toBe(true)
    expect(isClockTime(t(6, 30))).toBe(true)
  })

  it('0時・13時・60分・3分・小数・負の数は範囲外', () => {
    expect(isClockTime(t(0, 0))).toBe(false)
    expect(isClockTime(t(13, 0))).toBe(false)
    expect(isClockTime(t(3, 60))).toBe(false)
    expect(isClockTime(t(3, 3))).toBe(false)
    expect(isClockTime(t(3.5, 0))).toBe(false)
    expect(isClockTime(t(3, 7.5))).toBe(false)
    expect(isClockTime(t(3, -5))).toBe(false)
  })
})

describe('listTimes', () => {
  it('144 通りで、すべて範囲内・重複なし', () => {
    const times = listTimes()
    expect(times).toHaveLength(TOTAL_TIMES)
    for (const time of times) expect(isClockTime(time)).toBe(true)
    expect(new Set(times.map(key)).size).toBe(TOTAL_TIMES)
  })

  it('時刻の早い順（先頭は 1時、最後は 12時55分）', () => {
    const times = listTimes()
    expect(times[0]).toEqual(t(1, 0))
    expect(times[1]).toEqual(t(1, 5))
    expect(times.at(-1)).toEqual(t(12, 55))
    const orders = times.map(timeOrder)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
  })
})

describe('timeOrder・isSameTime', () => {
  it('1時から 12時の順に大きくなる', () => {
    expect(timeOrder(t(1, 0))).toBeLessThan(timeOrder(t(1, 5)))
    expect(timeOrder(t(1, 55))).toBeLessThan(timeOrder(t(2, 0)))
    expect(timeOrder(t(11, 55))).toBeLessThan(timeOrder(t(12, 0)))
  })

  it('時と分がどちらも同じときだけ同じ時刻', () => {
    expect(isSameTime(t(3, 25), t(3, 25))).toBe(true)
    expect(isSameTime(t(3, 25), t(4, 25))).toBe(false)
    expect(isSameTime(t(3, 25), t(3, 30))).toBe(false)
  })
})

describe('formatTime', () => {
  it('0分は「3時」', () => {
    expect(formatTime(t(3, 0))).toBe('3時')
  })

  it('5分は「05」と書かない', () => {
    expect(formatTime(t(3, 5))).toBe('3時5分')
  })

  it('30分は「半」にしない', () => {
    expect(formatTime(t(3, 30))).toBe('3時30分')
  })

  it('12時台は「12時」「12時15分」', () => {
    expect(formatTime(t(12, 0))).toBe('12時')
    expect(formatTime(t(12, 15))).toBe('12時15分')
  })
})

describe('hourHandAngle・minuteHandAngle', () => {
  it.each([
    [t(12, 0), 0, 0],
    [t(3, 0), 90, 0],
    [t(3, 30), 105, 180],
    [t(6, 45), 202.5, 270],
    [t(12, 55), 27.5, 330],
  ])('%o は短い針 %d 度・長い針 %d 度', (time, hour, minute) => {
    expect(hourHandAngle(time)).toBe(hour)
    expect(minuteHandAngle(time)).toBe(minute)
  })
})

describe('shiftHour', () => {
  it('時だけを前後にずらし、分は変えない', () => {
    expect(shiftHour(t(3, 25), 1)).toEqual(t(4, 25))
    expect(shiftHour(t(3, 25), -1)).toEqual(t(2, 25))
  })

  it('12 の次は 1、1 の前は 12', () => {
    expect(shiftHour(t(12, 40), 1)).toEqual(t(1, 40))
    expect(shiftHour(t(1, 40), -1)).toEqual(t(12, 40))
  })

  it('引数を書き換えない', () => {
    const time = t(3, 25)
    shiftHour(time, 1)
    expect(time).toEqual(t(3, 25))
  })
})

describe('offsetTime', () => {
  it('分をずらし、時をまたぐときは時も進める・もどす', () => {
    expect(offsetTime(t(3, 55), 5)).toEqual(t(4, 0))
    expect(offsetTime(t(12, 55), 5)).toEqual(t(1, 0))
    expect(offsetTime(t(1, 0), -5)).toEqual(t(12, 55))
    expect(offsetTime(t(3, 0), -10)).toEqual(t(2, 50))
    expect(offsetTime(t(3, 20), 10)).toEqual(t(3, 30))
  })

  it('12時台をまたぐ境界', () => {
    expect(offsetTime(t(12, 0), -5)).toEqual(t(11, 55))
    expect(offsetTime(t(12, 0), -10)).toEqual(t(11, 50))
    expect(offsetTime(t(12, 5), -10)).toEqual(t(11, 55))
    expect(offsetTime(t(11, 55), 10)).toEqual(t(12, 5))
    expect(offsetTime(t(12, 50), 10)).toEqual(t(1, 0))
  })

  it('どの時刻に ±5分・±10分しても、5分きざみの時刻になり、正解と重ならない', () => {
    const results = listTimes().flatMap((time) =>
      FALLBACK_OFFSETS.map((offset) => ({ time, shifted: offsetTime(time, offset) })),
    )
    expect(results.filter(({ shifted }) => !isClockTime(shifted))).toEqual([])
    expect(results.filter(({ time, shifted }) => isSameTime(time, shifted))).toEqual([])
  })
})

describe('readingMistakes', () => {
  it('3時50分：時のずれ（4時50分か 2時50分の一方）・3時10分・10時15分', () => {
    for (const seed of SEEDS) {
      const mistakes = readingMistakes(t(3, 50), createSeededRandom(seed))
      expect(mistakes).toHaveLength(3)
      expect(containsTime(mistakes, t(3, 10))).toBe(true)
      expect(containsTime(mistakes, t(10, 15))).toBe(true)
      const shifted = [t(4, 50), t(2, 50)].filter((x) => containsTime(mistakes, x))
      expect(shifted).toHaveLength(1)
    }
  })

  it('時のずれは +1 と −1 のどちらも出る（シードによって変わる）', () => {
    const shifted = new Set(
      SEEDS.flatMap((seed) =>
        readingMistakes(t(3, 50), createSeededRandom(seed))
          .filter((x) => x.minute === 50)
          .map(key),
      ),
    )
    expect(shifted).toEqual(new Set(['4:50', '2:50']))
  })

  it('25分・50分：長い針の数字をそのまま分と読んだ時刻（3時5分・12時10分）を含む', () => {
    for (const seed of SEEDS) {
      expect(containsTime(readingMistakes(t(3, 25), createSeededRandom(seed)), t(3, 5))).toBe(true)
      expect(containsTime(readingMistakes(t(12, 50), createSeededRandom(seed)), t(12, 10))).toBe(
        true,
      )
    }
  })

  it('3時40分：長い針の数字（8）は 5分きざみでないので、分と読む候補を作らない', () => {
    for (const seed of SEEDS) {
      const mistakes = readingMistakes(t(3, 40), createSeededRandom(seed))
      expect(containsTime(mistakes, t(3, 8))).toBe(false)
      expect(mistakes).toHaveLength(2)
    }
  })

  it('2時10分・12時：針を取りちがえても正解と同じなので含まない', () => {
    for (const seed of SEEDS) {
      expect(readingMistakes(t(2, 10), createSeededRandom(seed))).toHaveLength(1)
      expect(readingMistakes(t(12, 0), createSeededRandom(seed))).toHaveLength(1)
    }
  })

  it('どの時刻でも、候補は 5分きざみで、正解と重ならず、重複せず、時の ±1 が両方入らない', () => {
    for (const time of listTimes()) {
      for (const seed of FEW_SEEDS) {
        const mistakes = readingMistakes(time, createSeededRandom(seed))
        expect(mistakes.length).toBeGreaterThanOrEqual(1)
        for (const m of mistakes) expect(isClockTime(m)).toBe(true)
        expect(containsTime(mistakes, time)).toBe(false)
        expect(new Set(mistakes.map(key)).size).toBe(mistakes.length)
        expect(
          containsTime(mistakes, hourPlus(time)) && containsTime(mistakes, hourMinus(time)),
        ).toBe(false)
      }
    }
  })
})

describe('pickDistractors', () => {
  it('候補が 3 つなら、候補から 2 つ選ぶ', () => {
    const candidates = [t(4, 50), t(3, 10), t(10, 15)]
    for (const seed of SEEDS) {
      const picked = pickDistractors(t(3, 50), candidates, createSeededRandom(seed))
      expect(picked).toHaveLength(2)
      for (const p of picked) expect(containsTime(candidates, p)).toBe(true)
      expect(new Set(picked.map(key)).size).toBe(2)
    }
  })

  it('候補が 1 つなら、±5分・±10分の時刻で 1 つ足す', () => {
    const time = t(12, 0)
    const fallbacks = FALLBACK_OFFSETS.map((offset) => offsetTime(time, offset))
    for (const seed of SEEDS) {
      const picked = pickDistractors(time, [t(1, 0)], createSeededRandom(seed))
      expect(picked).toHaveLength(2)
      expect(containsTime(picked, t(1, 0))).toBe(true)
      const added = picked.filter((p) => !isSameTime(p, t(1, 0)))
      expect(added).toHaveLength(1)
      for (const a of added) expect(containsTime(fallbacks, a)).toBe(true)
    }
  })

  it('候補が 0 でも、必ず 2 つ返し、正解と重ならない', () => {
    for (const time of listTimes()) {
      const picked = pickDistractors(time, [], createSeededRandom(1))
      expect(picked).toHaveLength(2)
      expect(containsTime(picked, time)).toBe(false)
      expect(new Set(picked.map(key)).size).toBe(2)
    }
  })

  it('±5分・±10分で足す時刻は、候補と重ならない', () => {
    // 3時の 5分前（2時55分）を候補に入れておく
    for (const seed of SEEDS) {
      const picked = pickDistractors(t(3, 0), [t(2, 55)], createSeededRandom(seed))
      expect(new Set(picked.map(key)).size).toBe(2)
    }
  })

  it('候補に正解や重複がまざっていても、使わない', () => {
    const time = t(3, 50)
    for (const seed of SEEDS) {
      const picked = pickDistractors(time, [time, t(4, 50), t(4, 50)], createSeededRandom(seed))
      expect(picked).toHaveLength(2)
      expect(containsTime(picked, time)).toBe(false)
      expect(new Set(picked.map(key)).size).toBe(2)
      expect(containsTime(picked, t(4, 50))).toBe(true)
    }
  })

  it('引数を書き換えない', () => {
    const candidates = [t(4, 50), t(3, 10), t(10, 15)]
    const copy = [...candidates]
    pickDistractors(t(3, 50), candidates, createSeededRandom(1))
    expect(candidates).toEqual(copy)
  })
})

describe('createChoices', () => {
  it('どの時刻でも：3 つ・正解を 1 つだけ含む・重複なし・5分きざみ・早い順・時の ±1 が両方入らない', () => {
    const problems: string[] = []
    for (const time of listTimes()) {
      for (const seed of FEW_SEEDS) {
        problems.push(...choiceProblems(time, createChoices(time, createSeededRandom(seed))))
      }
    }
    expect(problems).toEqual([])
  })

  it('同じシードなら同じ選択肢', () => {
    expect(createChoices(t(3, 50), createSeededRandom(7))).toEqual(
      createChoices(t(3, 50), createSeededRandom(7)),
    )
  })
})

describe('generateQuestions', () => {
  it('指定した数の問題を作り、同じ時刻は 2 回出ない。選択肢は条件を満たす', () => {
    const problems: string[] = []
    for (const count of COUNTS) {
      // 144 問（すべての時刻）は 1 回が重いので、シードを減らす
      for (const seed of count === TOTAL_TIMES ? FEW_SEEDS : SEEDS) {
        const questions = generateQuestions(count, createSeededRandom(seed))
        if (questions.length !== count) problems.push(`${count}問・シード ${seed}：数がちがう`)
        if (new Set(questions.map((q) => key(q.time))).size !== count) {
          problems.push(`${count}問・シード ${seed}：同じ時刻がある`)
        }
        for (const q of questions) problems.push(...choiceProblems(q.time, q.choices))
      }
    }
    expect(problems).toEqual([])
  })

  it('出題数が負・小数・145 以上なら RangeError', () => {
    expect(() => generateQuestions(-1)).toThrow(RangeError)
    expect(() => generateQuestions(1.5)).toThrow(RangeError)
    expect(() => generateQuestions(Number.NaN)).toThrow(RangeError)
    expect(() => generateQuestions(TOTAL_TIMES + 1)).toThrow(RangeError)
  })

  it('同じシードなら同じ問題', () => {
    expect(generateQuestions(10, createSeededRandom(3))).toEqual(
      generateQuestions(10, createSeededRandom(3)),
    )
  })

  it('シードが変わると、出る時刻も変わる', () => {
    const firsts = new Set(
      SEEDS.map((seed) => {
        const [first] = generateQuestions(1, createSeededRandom(seed))
        return first ? key(first.time) : ''
      }),
    )
    expect(firsts.size).toBeGreaterThan(10)
  })

  it('乱数が端の値（0・1 に近い値）でも 15 問の条件を満たす', () => {
    for (const random of EDGE_RANDOMS) {
      const questions = generateQuestions(15, random)
      expect(questions).toHaveLength(15)
      expect(new Set(questions.map((q) => key(q.time))).size).toBe(15)
      expect(questions.flatMap((q) => choiceProblems(q.time, q.choices))).toEqual([])
    }
  })
})

describe('isCorrect・evaluateAttempt', () => {
  const question: ClockReadingQuestion = {
    time: t(3, 25),
    choices: [t(2, 25), t(3, 5), t(3, 25)],
  }

  it('正解の時刻だけを正解と判定する', () => {
    expect(isCorrect(question, t(3, 25))).toBe(true)
    expect(isCorrect(question, t(2, 25))).toBe(false)
    expect(isCorrect(question, t(3, 5))).toBe(false)
  })

  it('1 回目で正解なら firstTry: true、2 回目なら false', () => {
    expect(evaluateAttempt(question, t(3, 25), 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, t(3, 25), 2)).toEqual({ kind: 'correct', firstTry: false })
  })

  it('1 回目の不正解は retry、最後（2 回目）の不正解は reveal', () => {
    expect(MAX_ATTEMPTS).toBe(2)
    expect(evaluateAttempt(question, t(2, 25), 1)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, t(3, 5), 2)).toEqual({ kind: 'reveal' })
  })
})

describe('ゲームの定義', () => {
  it('レベルはない', () => {
    expect(clockReadingGame.levels).toEqual([])
  })

  it('選べる出題数の最大でも問題を作れる', () => {
    const max = Math.max(...getQuestionCounts(clockReadingGame))
    for (const seed of SEEDS) {
      expect(generateQuestions(max, createSeededRandom(seed))).toHaveLength(max)
    }
  })
})

describe('generateRun', () => {
  it('どのレベルでも「何問とけるか」の 120 問を作れ、同じ問題が続かない', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const questions = generateRun(120, createSeededRandom(seed))
      expect(questions).toHaveLength(120)
      questions.forEach((question, i) => expect(question).not.toEqual(questions[i - 1]))
    }
  })
})
