import { describe, expect, it } from 'vitest'
import type { GameDefinition } from '@/types/game'
import { GAMES } from '@/games'
import { createSeededRandom } from '@/utils/random'
import { RANDOM_MIX_ID } from './constants'
import { createMix, levelIdFor, toRandomMixLevel } from './logic'

function game(id: string, levelIds: readonly string[] = []): GameDefinition {
  return {
    id,
    title: id,
    description: '',
    picture: {},
    levels: levelIds.map((levelId) => ({ id: levelId, label: levelId })),
    component: () => Promise.resolve({}),
  }
}

const THREE = [game('a'), game('b', ['easy', 'normal', 'hard']), game('c', ['x', 'y', 'z'])]
const idsOf = (games: readonly GameDefinition[], count: number, seed: number) =>
  createMix(games, 'easy', count, createSeededRandom(seed)).map((entry) => entry.game.id)

describe('toRandomMixLevel', () => {
  it('正しいレベルはそのまま、不正な値は easy にする', () => {
    expect(toRandomMixLevel('normal')).toBe('normal')
    expect(toRandomMixLevel('hard')).toBe('hard')
    expect(toRandomMixLevel('unknown')).toBe('easy')
    expect(toRandomMixLevel(null)).toBe('easy')
  })
})

describe('levelIdFor', () => {
  it('ID がちがっても、レベルの並び順で対応させる', () => {
    const target = game('words', ['three', 'four', 'five'])
    expect(levelIdFor(target, 'easy')).toBe('three')
    expect(levelIdFor(target, 'normal')).toBe('four')
    expect(levelIdFor(target, 'hard')).toBe('five')
  })

  it('レベルが足りないゲームは最後のレベル、レベルのないゲームは null', () => {
    expect(levelIdFor(game('two', ['p', 'q']), 'hard')).toBe('q')
    expect(levelIdFor(game('none'), 'hard')).toBeNull()
  })

  it('登録されているゲームは、レベルが 3 つあるか、レベルがない', () => {
    for (const { levels } of GAMES) expect([0, 3]).toContain(levels.length)
  })
})

describe('createMix', () => {
  it('出題数のとおりに作り、全部のゲームを出し終わるまで同じゲームを出さない', () => {
    const games = GAMES.filter(({ id }) => id !== RANDOM_MIX_ID)
    for (let seed = 1; seed <= 100; seed++) {
      for (const count of [5, 10, 15]) {
        const ids = idsOf(games, count, seed)
        expect(ids).toHaveLength(count)
        expect(new Set(ids).size).toBe(Math.min(count, games.length))
      }
    }
  })

  it('2 周目に入っても、周ごとに 1 回ずつ出し、同じゲームを続けて出さない', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const ids = idsOf(THREE, 9, seed)
      for (let i = 0; i < 9; i += 3) expect(new Set(ids.slice(i, i + 3)).size).toBe(3)
      for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1])
    }
  })

  it('どのゲームも 1 問目に出ることがある', () => {
    const firsts = new Set<string | undefined>()
    for (let seed = 1; seed <= 100; seed++) firsts.add(idsOf(THREE, 1, seed)[0])
    expect(firsts.size).toBe(THREE.length)
  })

  it('選んだレベルに合わせて、ゲームごとのレベルを付ける', () => {
    const mix = createMix(THREE, 'normal', 3, createSeededRandom(1))
    const levels = Object.fromEntries(mix.map((entry) => [entry.game.id, entry.levelId]))
    expect(levels).toEqual({ a: null, b: 'normal', c: 'y' })
  })

  it('ゲームが 1 つだけなら、同じゲームをくり返す', () => {
    expect(idsOf([game('only')], 3, 1)).toEqual(['only', 'only', 'only'])
  })

  it('0 問なら空。ゲームがない・出題数が正しくないときはエラー', () => {
    expect(createMix(THREE, 'easy', 0)).toEqual([])
    expect(() => createMix([], 'easy', 5)).toThrow(RangeError)
    expect(() => createMix(THREE, 'easy', -1)).toThrow(RangeError)
    expect(() => createMix(THREE, 'easy', 1.5)).toThrow(RangeError)
  })
})
