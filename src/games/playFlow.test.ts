import { describe, expect, it } from 'vitest'
import type { GameDefinition } from '@/types/game'
import { guardStep, nextLocation, previousLocation } from './playFlow'

const base = { title: '', description: '', picture: {}, component: () => Promise.resolve({}) }
const LEVELED: GameDefinition = {
  ...base,
  id: 'leveled',
  levels: [{ id: 'easy', label: 'やさしい' }],
  shortQuestions: true,
}
const FLAT: GameDefinition = { ...base, id: 'flat', levels: [], shortQuestions: true }
const LONG: GameDefinition = { ...base, id: 'long', levels: [] }
const GAMES = [LEVELED, FLAT, LONG]

const at = (name: string, gameId: string, query?: Record<string, string>) => ({
  name,
  params: { gameId },
  ...(query ? { query } : {}),
})

describe('nextLocation', () => {
  it('ふつう：レベル → 出題数 → 問題（URL は今までと同じ）', () => {
    expect(nextLocation(LEVELED, {})).toEqual(at('level', 'leveled'))
    expect(nextLocation(LEVELED, { level: 'easy' })).toEqual(
      at('count', 'leveled', { level: 'easy' }),
    )
    expect(nextLocation(LEVELED, { level: 'easy', count: '10' })).toEqual(
      at('play', 'leveled', { level: 'easy', count: '10' }),
    )
  })

  it('何問とけるか：レベル → 時間 → 問題', () => {
    const query = { mode: 'sprint', level: 'easy' }
    expect(nextLocation(LEVELED, query)).toEqual(at('time', 'leveled', query))
    expect(nextLocation(LEVELED, { ...query, time: '30' })).toEqual(
      at('play', 'leveled', { ...query, time: '30' }),
    )
  })

  it('時間内にとく：出題数 → 時間 → 問題（レベルのないゲーム）', () => {
    expect(nextLocation(FLAT, { mode: 'limit' })).toEqual(at('count', 'flat', { mode: 'limit' }))
    const query = { mode: 'limit', count: '5' }
    expect(nextLocation(FLAT, query)).toEqual(at('time', 'flat', query))
    expect(nextLocation(FLAT, { ...query, time: '60' })).toEqual(
      at('play', 'flat', { ...query, time: '60' }),
    )
  })

  it('時間を測る：出題数 → 問題', () => {
    const query = { mode: 'measure', count: '5' }
    expect(nextLocation(LONG, query)).toEqual(at('play', 'long', query))
  })

  it('使えないモードはトップにもどる', () => {
    expect(nextLocation(LONG, { mode: 'sprint' })).toEqual({ name: 'top' })
  })
})

describe('previousLocation', () => {
  it('1 つ前の画面にもどり、そこで選ぶ値から先を消す', () => {
    const query = { mode: 'limit', level: 'easy', count: '5', time: '60' }
    expect(previousLocation(LEVELED, 'play', query)).toEqual(
      at('time', 'leveled', { mode: 'limit', level: 'easy', count: '5' }),
    )
    expect(previousLocation(LEVELED, 'time', query)).toEqual(
      at('count', 'leveled', { mode: 'limit', level: 'easy' }),
    )
    expect(previousLocation(LEVELED, 'count', query)).toEqual(
      at('level', 'leveled', { mode: 'limit' }),
    )
  })

  it('最初の画面からはトップにもどる', () => {
    expect(previousLocation(LEVELED, 'level', {})).toEqual({ name: 'top' })
    expect(previousLocation(FLAT, 'count', {})).toEqual({ name: 'top' })
  })
})

describe('guardStep', () => {
  it('前の画面の値がそろっていれば通す', () => {
    expect(guardStep('level', 'leveled', {}, GAMES)).toBe(true)
    expect(guardStep('count', 'leveled', { level: 'easy' }, GAMES)).toBe(true)
    expect(guardStep('play', 'flat', { count: '5' }, GAMES)).toBe(true)
  })

  it('足りない・正しくない値があれば、それを選ぶ画面へ移る', () => {
    expect(guardStep('level', 'flat', {}, GAMES)).toEqual(at('count', 'flat'))
    expect(guardStep('count', 'leveled', { level: 'x' }, GAMES)).toEqual(at('level', 'leveled'))
    expect(guardStep('play', 'flat', { count: '7' }, GAMES)).toEqual(at('count', 'flat'))
    expect(guardStep('count', 'flat', { mode: 'sprint' }, GAMES)).toEqual(
      at('time', 'flat', { mode: 'sprint' }),
    )
    expect(guardStep('time', 'flat', { count: '5' }, GAMES)).toEqual(
      at('play', 'flat', { count: '5' }),
    )
  })

  it('ゲーム・モードが正しくなければトップへ移る', () => {
    expect(guardStep('level', 'unknown', {}, GAMES)).toEqual({ name: 'top' })
    expect(guardStep('count', 'long', { mode: 'limit' }, GAMES)).toEqual({ name: 'top' })
  })
})
