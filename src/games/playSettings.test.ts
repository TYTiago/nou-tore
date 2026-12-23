import { describe, expect, it } from 'vitest'
import type { GameDefinition } from '@/types/game'
import { DEFAULT_QUESTION_COUNTS, DEFAULT_SCORE_LABEL, GAMES } from './index'
import {
  gamesForMode,
  getQuestionCounts,
  getScoreLabel,
  resolveGame,
  resolveLevel,
  resolveModeId,
  resolvePlaySettings,
  resolveQuestionCount,
} from './playSettings'

const loader = () => Promise.resolve({})
const picture = {}

const WITH_LEVELS: GameDefinition = {
  id: 'with-levels',
  title: 'レベルあり',
  description: '',
  picture,
  levels: [
    { id: 'easy', label: 'やさしい' },
    { id: 'hard', label: 'むずかしい' },
  ],
  component: loader,
}

const NO_LEVELS: GameDefinition = {
  id: 'no-levels',
  title: 'レベルなし',
  description: '',
  picture,
  levels: [],
  questionCounts: [3, 6],
  shortQuestions: true,
  component: loader,
}

const TEST_GAMES = [WITH_LEVELS, NO_LEVELS]

describe('GAMES（ゲームの登録一覧）', () => {
  it('ゲームID が重複せず、kebab-case になっている', () => {
    const ids = GAMES.map((game) => game.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('各ゲームのレベルID が重複しない', () => {
    for (const game of GAMES) {
      const ids = game.levels.map((level) => level.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('出題数の選択肢が正の整数', () => {
    for (const game of GAMES) {
      for (const count of getQuestionCounts(game)) {
        expect(Number.isInteger(count) && count > 0).toBe(true)
      }
    }
  })
})

describe('getQuestionCounts', () => {
  it('ゲームで指定がなければ共通の選択肢を使う', () => {
    expect(getQuestionCounts(WITH_LEVELS)).toEqual(DEFAULT_QUESTION_COUNTS)
    expect(getQuestionCounts(NO_LEVELS)).toEqual([3, 6])
  })
})

describe('resolveGame', () => {
  it('ID でゲームを探す（クエリが配列でも先頭を使う）', () => {
    expect(resolveGame('no-levels', TEST_GAMES)).toBe(NO_LEVELS)
    expect(resolveGame(['with-levels'], TEST_GAMES)).toBe(WITH_LEVELS)
  })

  it('存在しない ID・文字列でない値は undefined', () => {
    expect(resolveGame('unknown', TEST_GAMES)).toBeUndefined()
    expect(resolveGame(undefined, TEST_GAMES)).toBeUndefined()
    expect(resolveGame(1, TEST_GAMES)).toBeUndefined()
  })
})

describe('resolveLevel', () => {
  it('レベルのないゲームは null', () => {
    expect(resolveLevel(NO_LEVELS, undefined)).toBeNull()
    expect(resolveLevel(NO_LEVELS, 'easy')).toBeNull()
  })

  it('レベルのあるゲームは、正しいレベルを返し、不正な値は undefined', () => {
    expect(resolveLevel(WITH_LEVELS, 'hard')?.label).toBe('むずかしい')
    expect(resolveLevel(WITH_LEVELS, 'normal')).toBeUndefined()
    expect(resolveLevel(WITH_LEVELS, undefined)).toBeUndefined()
  })
})

describe('resolveQuestionCount', () => {
  it('選択肢にある数だけを受け入れる', () => {
    expect(resolveQuestionCount(WITH_LEVELS, '10')).toBe(10)
    expect(resolveQuestionCount(WITH_LEVELS, '7')).toBeUndefined()
    expect(resolveQuestionCount(WITH_LEVELS, 'abc')).toBeUndefined()
    expect(resolveQuestionCount(WITH_LEVELS, undefined)).toBeUndefined()
    expect(resolveQuestionCount(NO_LEVELS, '3')).toBe(3)
  })
})

describe('resolvePlaySettings', () => {
  it('すべて正しければ設定を返す', () => {
    expect(resolvePlaySettings('with-levels', { level: 'easy', count: '5' }, TEST_GAMES)).toEqual({
      game: WITH_LEVELS,
      level: WITH_LEVELS.levels[0],
      questionCount: 5,
      mode: { id: 'normal' },
    })
    expect(resolvePlaySettings('no-levels', { count: '6' }, TEST_GAMES)).toEqual({
      game: NO_LEVELS,
      level: null,
      questionCount: 6,
      mode: { id: 'normal' },
    })
  })

  it('どれか 1 つでも不正なら undefined', () => {
    expect(
      resolvePlaySettings('unknown', { level: 'easy', count: '5' }, TEST_GAMES),
    ).toBeUndefined()
    expect(
      resolvePlaySettings('with-levels', { level: 'normal', count: '5' }, TEST_GAMES),
    ).toBeUndefined()
    expect(
      resolvePlaySettings('with-levels', { level: 'easy', count: '4' }, TEST_GAMES),
    ).toBeUndefined()
  })
})

describe('getScoreLabel', () => {
  const WITH_LABEL: GameDefinition = { ...NO_LEVELS, id: 'with-label', scoreLabel: 'ゴール' }

  it('scoreLabel があればその言葉', () => {
    expect(getScoreLabel('with-label', [...TEST_GAMES, WITH_LABEL])).toBe('ゴール')
  })

  it('scoreLabel がない・見つからないゲームは「正解」', () => {
    expect(DEFAULT_SCORE_LABEL).toBe('正解')
    expect(getScoreLabel('with-levels', TEST_GAMES)).toBe('正解')
    expect(getScoreLabel('unknown', TEST_GAMES)).toBe('正解')
  })

  it('登録しためいろは「ゴール」', () => {
    expect(getScoreLabel('maze')).toBe('ゴール')
  })
})

describe('モードと時間', () => {
  it('時間制限のあるモードは、要件書で決めた短いゲームだけで使える', () => {
    const short = [
      'add-sub',
      'janken',
      'calc-sign',
      'clock-reading',
      'odd-one-out',
      'opposite-word',
      'shiritori',
      'balance-scale',
    ]
    for (const mode of ['sprint', 'limit'] as const) {
      expect(new Set(gamesForMode(mode).map((game) => game.id))).toEqual(new Set(short))
    }
    for (const mode of ['normal', 'measure'] as const) expect(gamesForMode(mode)).toEqual(GAMES)
  })

  it('指定なしは「ふつう」。知らないモード・使えないモードは undefined', () => {
    expect(resolveModeId(WITH_LEVELS, undefined)).toBe('normal')
    expect(resolveModeId(WITH_LEVELS, 'measure')).toBe('measure')
    expect(resolveModeId(WITH_LEVELS, 'sprint')).toBeUndefined()
    expect(resolveModeId(NO_LEVELS, 'sprint')).toBe('sprint')
    expect(resolveModeId(NO_LEVELS, 'unknown')).toBeUndefined()
  })

  it('何問とけるかは出題数なし、時間内にとくは出題数と時間の両方が必要', () => {
    expect(resolvePlaySettings('no-levels', { mode: 'sprint', time: '30' }, TEST_GAMES)).toEqual({
      game: NO_LEVELS,
      level: null,
      questionCount: null,
      mode: { id: 'sprint', limitSeconds: 30 },
    })
    const limit = { mode: 'limit', count: '3', time: '180' }
    expect(resolvePlaySettings('no-levels', limit, TEST_GAMES)).toMatchObject({
      questionCount: 3,
      mode: { id: 'limit', limitSeconds: 180 },
    })
    for (const wrong of [{ time: '30' }, { time: undefined }, { count: undefined }]) {
      expect(resolvePlaySettings('no-levels', { ...limit, ...wrong }, TEST_GAMES)).toBeUndefined()
    }
  })
})
