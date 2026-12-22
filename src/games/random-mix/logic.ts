import type { GameDefinition } from '@/types/game'
import { shuffle, type RandomFn } from '@/utils/random'
import type { MixEntry, RandomMixLevelId } from './types'

/** レベルの順番（各ゲームのレベルと、並び順で対応させる） */
const LEVEL_ORDER: readonly RandomMixLevelId[] = ['easy', 'normal', 'hard']

/** 正しくないレベルは「やさしい」にする */
export function toRandomMixLevel(level: string | null): RandomMixLevelId {
  return LEVEL_ORDER.find((id) => id === level) ?? 'easy'
}

/**
 * おまかせのレベルに当たる、そのゲームのレベルの ID。
 * 「ことばにする」（3文字・4文字・5文字）のように ID がちがうゲームもあるので、並び順で決める。
 */
export function levelIdFor(game: GameDefinition, level: RandomMixLevelId): string | null {
  const matched = game.levels[LEVEL_ORDER.indexOf(level)] ?? game.levels.at(-1)
  return matched?.id ?? null
}

/**
 * 出すゲームの順番を決める。
 * 全部のゲームを 1 回ずつ出し終わるまで同じゲームは出さない。次の周に入るときも、同じゲームを続けない。
 */
export function createMix(
  games: readonly GameDefinition[],
  level: RandomMixLevelId,
  count: number,
  random: RandomFn = Math.random,
): MixEntry[] {
  if (games.length === 0) throw new RangeError('createMix: ゲームがありません')
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`createMix: 出題数が正しくありません（${count}）`)
  }
  const order: GameDefinition[] = []
  while (order.length < count) {
    const round = shuffle(games, random)
    const [first, ...rest] = round
    // 前の周の最後と同じゲームで始まるときは、そのゲームをこの周の最後に回す
    order.push(...(first && first === order.at(-1) ? [...rest, first] : round))
  }
  return order.slice(0, count).map((game) => ({ game, levelId: levelIdFor(game, level) }))
}
