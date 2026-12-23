import { createQuestionRun } from '@/utils/questionRun'
import { pickOne, shuffle, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import type { ClockReadingQuestion, ClockTime } from './types'

/** 選択肢の数 */
export const CHOICE_COUNT = 3

/** 1 問あたりの回答の回数 */
export const MAX_ATTEMPTS = 2

/** 文字盤の数字の数（12 時間制） */
export const HOURS_ON_DIAL = 12

export const MINUTES_PER_HOUR = 60

/** 出す時刻のきざみ（分） */
export const MINUTE_STEP = 5

/** 文字盤の数字 1 つ分の分（長い針が「2」なら 10分） */
export const MINUTES_PER_DIAL_NUMBER = 5

/** 短い針が 1 時間で進む角度（360 ÷ 12） */
export const DEGREES_PER_HOUR = 30

/** 長い針が 1 分で進む角度（360 ÷ 60） */
export const DEGREES_PER_MINUTE = 6

/** 読みまちがいの候補が足りないときに使う、正解からずらす分 */
export const FALLBACK_OFFSETS = [-10, -5, 5, 10] as const

/** 時を 1 つずらす向き（+1 と −1 のどちらか 1 つだけを使う） */
const HOUR_SHIFTS: readonly number[] = [1, -1]

const MINUTES_PER_HALF_DAY = HOURS_ON_DIAL * MINUTES_PER_HOUR

export function isClockTime(time: ClockTime): boolean {
  const { hour, minute } = time
  return (
    Number.isInteger(hour) &&
    hour >= 1 &&
    hour <= HOURS_ON_DIAL &&
    Number.isInteger(minute) &&
    minute >= 0 &&
    minute < MINUTES_PER_HOUR &&
    minute % MINUTE_STEP === 0
  )
}

/** 1時〜12時 × 0〜55分（5分きざみ）を、時刻の早い順に返す */
export function listTimes(): ClockTime[] {
  const times: ClockTime[] = []
  for (let hour = 1; hour <= HOURS_ON_DIAL; hour++) {
    for (let minute = 0; minute < MINUTES_PER_HOUR; minute += MINUTE_STEP) {
      times.push({ hour, minute })
    }
  }
  return times
}

/** 並べるときの値（1時 → 12時の順） */
export function timeOrder(time: ClockTime): number {
  return time.hour * MINUTES_PER_HOUR + time.minute
}

export function isSameTime(a: ClockTime, b: ClockTime): boolean {
  return a.hour === b.hour && a.minute === b.minute
}

/** 「3時」「3時25分」（分は「05」と書かない） */
export function formatTime(time: ClockTime): string {
  return time.minute === 0 ? `${time.hour}時` : `${time.hour}時${time.minute}分`
}

/** 短い針の角度（12 の向きを 0 度、右回り）。3時30分なら 3 と 4 のまん中 */
export function hourHandAngle(time: ClockTime): number {
  return (
    (time.hour % HOURS_ON_DIAL) * DEGREES_PER_HOUR +
    (time.minute * DEGREES_PER_HOUR) / MINUTES_PER_HOUR
  )
}

/** 長い針の角度（12 の向きを 0 度、右回り） */
export function minuteHandAngle(time: ClockTime): number {
  return time.minute * DEGREES_PER_MINUTE
}

/** 0〜11 を 1〜12 の「時」にする（0 は 12） */
function toDialHour(value: number): number {
  const hour = ((value % HOURS_ON_DIAL) + HOURS_ON_DIAL) % HOURS_ON_DIAL
  return hour === 0 ? HOURS_ON_DIAL : hour
}

/** 「時」を delta だけずらす（12 の次は 1、1 の前は 12）。分はそのまま */
export function shiftHour(time: ClockTime, delta: number): ClockTime {
  return { hour: toDialHour(time.hour + delta), minute: time.minute }
}

/** 時刻を minutes 分ずらす（12時55分の 5分後は 1時） */
export function offsetTime(time: ClockTime, minutes: number): ClockTime {
  const total =
    ((((time.hour % HOURS_ON_DIAL) * MINUTES_PER_HOUR + time.minute + minutes) %
      MINUTES_PER_HALF_DAY) +
      MINUTES_PER_HALF_DAY) %
    MINUTES_PER_HALF_DAY
  return {
    hour: toDialHour(Math.floor(total / MINUTES_PER_HOUR)),
    minute: total % MINUTES_PER_HOUR,
  }
}

/** times に time と同じ時刻があるか */
function includesTime(times: readonly ClockTime[], time: ClockTime): boolean {
  return times.some((t) => isSameTime(t, time))
}

/**
 * 読みまちがいの候補（設計書 4.3）。
 * 正解と同じもの・5分きざみでないもの・候補どうしの重複は除く。
 */
export function readingMistakes(time: ClockTime, random: RandomFn = Math.random): ClockTime[] {
  // 長い針の指す数字（0分なら 12）
  const dialNumber = time.minute / MINUTES_PER_DIAL_NUMBER || HOURS_ON_DIAL
  const candidates: ClockTime[] = [
    // 時を 1 つずらす（+1 と −1 の両方を入れると、早い順で正解が必ずまん中になるため 1 つだけ）
    shiftHour(time, pickOne(HOUR_SHIFTS, random)),
    // 長い針の数字をそのまま分と読む（5分きざみになるときだけ残る）
    { hour: time.hour, minute: dialNumber },
    // 針を取りちがえる（長い針の数字を「時」、短い針の数字 × 5 を「分」と読む）
    { hour: dialNumber, minute: (time.hour % HOURS_ON_DIAL) * MINUTES_PER_DIAL_NUMBER },
  ]
  const mistakes: ClockTime[] = []
  for (const candidate of candidates) {
    if (!isClockTime(candidate) || isSameTime(candidate, time)) continue
    if (!includesTime(mistakes, candidate)) mistakes.push(candidate)
  }
  return mistakes
}

/**
 * まちがいの選択肢を 2 つ選ぶ。候補が足りなければ、±5分・±10分の時刻で埋める。
 * 候補のうち、正解と同じもの・重複は使わない。
 */
export function pickDistractors(
  time: ClockTime,
  candidates: readonly ClockTime[],
  random: RandomFn = Math.random,
): ClockTime[] {
  const distractorCount = CHOICE_COUNT - 1
  // 正解と同じもの・重複は除いておく（呼び出し側の誤りで正解が 2 つ出ないように）
  const usable: ClockTime[] = []
  for (const candidate of candidates) {
    if (!isSameTime(candidate, time) && !includesTime(usable, candidate)) usable.push(candidate)
  }
  const picked = shuffle(usable, random).slice(0, distractorCount)
  if (picked.length < distractorCount) {
    for (const offset of shuffle(FALLBACK_OFFSETS, random)) {
      if (picked.length >= distractorCount) break
      const fallback = offsetTime(time, offset)
      if (!isSameTime(fallback, time) && !includesTime(picked, fallback)) picked.push(fallback)
    }
  }
  return picked
}

/** 正解と、読みまちがいから作った 2 つを合わせ、時刻の早い順に並べる */
export function createChoices(time: ClockTime, random: RandomFn = Math.random): ClockTime[] {
  const distractors = pickDistractors(time, readingMistakes(time, random), random)
  return [time, ...distractors].sort((a, b) => timeOrder(a) - timeOrder(b))
}

/** count 問の問題を作る。1 回のプレイの中で同じ時刻は出さない */
export function generateQuestions(
  count: number,
  random: RandomFn = Math.random,
): ClockReadingQuestion[] {
  const times = listTimes()
  if (!Number.isInteger(count) || count < 0 || count > times.length) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  return shuffle(times, random)
    .slice(0, count)
    .map((time) => ({ time, choices: createChoices(time, random) }))
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(count: number, random: RandomFn = Math.random): ClockReadingQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(size, random),
    keyOf: ({ time }) => `${time.hour}:${time.minute}`,
    unique: true,
  })
}

export function isCorrect(question: ClockReadingQuestion, choice: ClockTime): boolean {
  return isSameTime(choice, question.time)
}

/** 回答の判定（attempt は 1 から数えた回数） */
export function evaluateAttempt(
  question: ClockReadingQuestion,
  choice: ClockTime,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, choice)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}
