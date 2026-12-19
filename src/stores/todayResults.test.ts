import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { PlayRecord } from '@/types/result'
import {
  isPlayRecord,
  parseRecords,
  TODAY_RESULTS_STORAGE_KEY,
  useTodayResultsStore,
} from './todayResults'

const RECORD: PlayRecord = {
  gameId: 'sample',
  gameTitle: 'サンプル',
  levelId: 'a',
  levelLabel: 'レベルA',
  questionCount: 10,
  answered: 10,
  correct: 8,
  quit: false,
}

describe('isPlayRecord', () => {
  it('正しい記録を受け入れる（レベルなしも含む）', () => {
    expect(isPlayRecord(RECORD)).toBe(true)
    expect(isPlayRecord({ ...RECORD, levelId: null, levelLabel: null })).toBe(true)
  })

  it('形式が正しくない値を受け入れない', () => {
    expect(isPlayRecord(null)).toBe(false)
    expect(isPlayRecord('文字列')).toBe(false)
    expect(isPlayRecord({ ...RECORD, gameId: 1 })).toBe(false)
    expect(isPlayRecord({ ...RECORD, quit: 'false' })).toBe(false)
    expect(isPlayRecord({ ...RECORD, answered: -1 })).toBe(false)
    expect(isPlayRecord({ ...RECORD, correct: 1.5 })).toBe(false)
  })

  it('正答数が解いた数を、解いた数が出題数を超える記録を受け入れない', () => {
    expect(isPlayRecord({ ...RECORD, answered: 5, correct: 6 })).toBe(false)
    expect(isPlayRecord({ ...RECORD, questionCount: 5, answered: 6, correct: 0 })).toBe(false)
  })
})

describe('parseRecords', () => {
  it('配列でなければ空配列を返す', () => {
    expect(parseRecords(null)).toEqual([])
    expect(parseRecords({})).toEqual([])
  })

  it('正しい記録だけを取り出す', () => {
    expect(parseRecords([RECORD, { gameId: 'こわれた記録' }])).toEqual([RECORD])
  })
})

describe('useTodayResultsStore', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('記録を追加すると合計と最新の記録が変わり、sessionStorage に保存される', () => {
    const store = useTodayResultsStore()
    store.addRecord(RECORD)
    store.addRecord({ ...RECORD, answered: 3, correct: 2, quit: true })

    expect(store.records).toHaveLength(2)
    expect(store.totalAnswered).toBe(13)
    expect(store.totalCorrect).toBe(10)
    expect(store.latestRecord?.quit).toBe(true)
    expect(
      JSON.parse(window.sessionStorage.getItem(TODAY_RESULTS_STORAGE_KEY) ?? '[]'),
    ).toHaveLength(2)
  })

  it('sessionStorage に保存された記録を読み込む', () => {
    window.sessionStorage.setItem(TODAY_RESULTS_STORAGE_KEY, JSON.stringify([RECORD]))
    const store = useTodayResultsStore()
    expect(store.records).toEqual([RECORD])
  })

  it('sessionStorage の中身がこわれていても空の状態で始まる', () => {
    window.sessionStorage.setItem(TODAY_RESULTS_STORAGE_KEY, '{こわれたJSON')
    const store = useTodayResultsStore()
    expect(store.records).toEqual([])
  })

  it('リセットするとすべて消え、sessionStorage からも消える', () => {
    const store = useTodayResultsStore()
    store.addRecord(RECORD)
    store.reset()

    expect(store.records).toEqual([])
    expect(store.totalAnswered).toBe(0)
    expect(store.latestRecord).toBeNull()
    expect(window.sessionStorage.getItem(TODAY_RESULTS_STORAGE_KEY)).toBeNull()
  })
})
