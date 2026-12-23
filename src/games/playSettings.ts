import type { GameDefinition, GameLevel } from '@/types/game'
import {
  LIMIT_SECONDS,
  SPRINT_SECONDS,
  isPlayModeId,
  type PlayMode,
  type PlayModeId,
} from '@/types/playMode'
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

/** URL のクエリ。画面を進むごとに、選んだ値が増えていく */
export interface PlayQuery {
  readonly level?: unknown
  readonly count?: unknown
  readonly mode?: unknown
  /** 制限時間（秒） */
  readonly time?: unknown
}

/** 時間制限のあるモードは、1 問が短いゲームだけで使える */
export function isModeAvailable(game: GameDefinition, modeId: PlayModeId): boolean {
  return modeId === 'sprint' || modeId === 'limit' ? game.shortQuestions === true : true
}

/** そのモードで使えるゲーム（登録の順） */
export function gamesForMode(
  modeId: PlayModeId,
  games: readonly GameDefinition[] = GAMES,
): GameDefinition[] {
  return games.filter((game) => isModeAvailable(game, modeId))
}

/** モードを取り出す。指定なしは「ふつう」、知らないモード・このゲームで使えないモードは undefined（不正） */
export function resolveModeId(game: GameDefinition, mode: unknown): PlayModeId | undefined {
  const id = single(mode) ?? 'normal'
  return isPlayModeId(id) && isModeAvailable(game, id) ? id : undefined
}

/** 時間の選択肢（秒）。時間を選ばないモードは空 */
export function getTimeOptions(modeId: PlayModeId): readonly number[] {
  if (modeId === 'sprint') return SPRINT_SECONDS
  return modeId === 'limit' ? LIMIT_SECONDS : []
}

/** 制限時間を取り出す。選択肢にない時間は undefined（不正） */
export function resolveTime(modeId: PlayModeId, time: unknown): number | undefined {
  const value = Number(single(time))
  return getTimeOptions(modeId).includes(value) ? value : undefined
}

export interface PlaySettings {
  readonly game: GameDefinition
  readonly level: GameLevel | null
  /** 選んだ出題数。「何問とけるか」は決めないので null */
  readonly questionCount: number | null
  readonly mode: PlayMode
}

/** ゲーム・レベル・出題数・モード・時間がすべて正しければ PlaySettings を返す */
export function resolvePlaySettings(
  gameId: unknown,
  query: PlayQuery,
  games: readonly GameDefinition[] = GAMES,
): PlaySettings | undefined {
  const game = resolveGame(gameId, games)
  if (!game) return undefined
  const level = resolveLevel(game, query.level)
  const modeId = resolveModeId(game, query.mode)
  if (level === undefined || modeId === undefined) return undefined

  const questionCount = modeId === 'sprint' ? null : resolveQuestionCount(game, query.count)
  if (questionCount === undefined) return undefined
  if (modeId === 'normal' || modeId === 'measure') {
    return { game, level, questionCount, mode: { id: modeId } }
  }
  const limitSeconds = resolveTime(modeId, query.time)
  if (limitSeconds === undefined) return undefined
  return { game, level, questionCount, mode: { id: modeId, limitSeconds } }
}
