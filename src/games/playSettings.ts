import type { GameDefinition, GameLevel } from '@/types/game'
import { DEFAULT_QUESTION_COUNTS, DEFAULT_SCORE_LABEL, GAMES } from './index'

/**
 * URL（ルートのパラメータ・クエリ）から、ゲーム・レベル・出題数を取り出して検証する。
 * URL は手で書き換えられるため、値は unknown として受け取る。
 */

export function getQuestionCounts(game: GameDefinition): readonly number[] {
  return game.questionCounts ?? DEFAULT_QUESTION_COUNTS
}

/** 結果の言葉（「〇問中 〇問 正解」の「正解」）。見つからないゲームは DEFAULT_SCORE_LABEL */
export function getScoreLabel(gameId: string, games: readonly GameDefinition[] = GAMES): string {
  return games.find((game) => game.id === gameId)?.scoreLabel ?? DEFAULT_SCORE_LABEL
}

/** 1 つの値に絞る（クエリは配列になることがあるため） */
function single(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value
}

export function resolveGame(
  gameId: unknown,
  games: readonly GameDefinition[] = GAMES,
): GameDefinition | undefined {
  const id = single(gameId)
  return typeof id === 'string' ? games.find((game) => game.id === id) : undefined
}

/**
 * レベルを取り出す。
 * - レベルのないゲーム：null
 * - レベルのあるゲームで、正しいレベル：そのレベル
 * - レベルのあるゲームで、指定なし・存在しないレベル：undefined（不正）
 */
export function resolveLevel(game: GameDefinition, levelId: unknown): GameLevel | null | undefined {
  if (game.levels.length === 0) return null
  const id = single(levelId)
  return typeof id === 'string' ? game.levels.find((level) => level.id === id) : undefined
}

/** 出題数を取り出す。選択肢にない数は undefined（不正） */
export function resolveQuestionCount(game: GameDefinition, count: unknown): number | undefined {
  const value = Number(single(count))
  return getQuestionCounts(game).includes(value) ? value : undefined
}

export interface PlaySettings {
  readonly game: GameDefinition
  readonly level: GameLevel | null
  readonly questionCount: number
}

/** ゲーム・レベル・出題数がすべて正しければ PlaySettings を返す */
export function resolvePlaySettings(
  gameId: unknown,
  levelId: unknown,
  count: unknown,
  games: readonly GameDefinition[] = GAMES,
): PlaySettings | undefined {
  const game = resolveGame(gameId, games)
  if (!game) return undefined
  const level = resolveLevel(game, levelId)
  if (level === undefined) return undefined
  const questionCount = resolveQuestionCount(game, count)
  if (questionCount === undefined) return undefined
  return { game, level, questionCount }
}
