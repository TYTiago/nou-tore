import type { GameDefinition } from '@/types/game'
import type { PlayModeId } from '@/types/playMode'
import { GAMES } from './index'
import {
  resolveGame,
  resolveLevel,
  resolveModeId,
  resolveQuestionCount,
  resolveTime,
  type PlayQuery,
} from './playSettings'

/**
 * トップから問題までの画面の順番。モードごとに、選ぶ画面がちがう。
 * 画面の名前は、ルーター（src/router/index.ts）の name と同じ。
 */
type SelectStep = 'level' | 'count' | 'time'
export type PlayStep = SelectStep | 'play'

export interface PlayLocation {
  readonly name: PlayStep | 'top'
  readonly params?: { readonly gameId: string }
  readonly query?: Record<string, string>
}

const MODE_STEPS: Readonly<Record<PlayModeId, readonly SelectStep[]>> = {
  normal: ['level', 'count'],
  sprint: ['level', 'time'],
  limit: ['level', 'count', 'time'],
  measure: ['level', 'count'],
}

const TOP: PlayLocation = { name: 'top' }

function selectSteps(game: GameDefinition, modeId: PlayModeId): readonly SelectStep[] {
  return MODE_STEPS[modeId].filter((step) => step !== 'level' || game.levels.length > 0)
}

/** その画面で選んだ値。まだ選んでいない・正しくないときは undefined */
function selectedValue(
  game: GameDefinition,
  modeId: PlayModeId,
  step: SelectStep,
  query: PlayQuery,
): string | undefined {
  switch (step) {
    case 'level':
      return resolveLevel(game, query.level)?.id
    case 'count':
      return resolveQuestionCount(game, query.count)?.toString()
    case 'time':
      return resolveTime(modeId, query.time)?.toString()
  }
}

/** step の画面の場所。それより前に選んだ値だけをクエリに入れる */
function locate(
  game: GameDefinition,
  modeId: PlayModeId,
  step: PlayStep,
  query: PlayQuery,
): PlayLocation {
  const kept: Record<string, string> = modeId === 'normal' ? {} : { mode: modeId }
  for (const selectStep of selectSteps(game, modeId)) {
    if (selectStep === step) break
    const value = selectedValue(game, modeId, selectStep, query)
    if (value !== undefined) kept[selectStep] = value
  }
  return {
    name: step,
    params: { gameId: game.id },
    ...(Object.keys(kept).length > 0 ? { query: kept } : {}),
  }
}

/** まだ選んでいない最初の画面。ぜんぶ選んであれば問題画面 */
export function nextLocation(game: GameDefinition, query: PlayQuery): PlayLocation {
  const modeId = resolveModeId(game, query.mode)
  if (modeId === undefined) return TOP
  const step =
    selectSteps(game, modeId).find(
      (selectStep) => selectedValue(game, modeId, selectStep, query) === undefined,
    ) ?? 'play'
  return locate(game, modeId, step, query)
}

/** 「もどる」で移る画面。最初の画面からはトップ */
export function previousLocation(
  game: GameDefinition,
  step: PlayStep,
  query: PlayQuery,
): PlayLocation {
  const modeId = resolveModeId(game, query.mode)
  if (modeId === undefined) return TOP
  const steps: readonly PlayStep[] = [...selectSteps(game, modeId), 'play']
  const previous = steps[steps.indexOf(step) - 1]
  return previous ? locate(game, modeId, previous, query) : TOP
}

/** URL で step の画面を直接開いてよいか。だめなら、代わりに開く画面を返す（ルーターの beforeEnter で使う） */
export function guardStep(
  step: PlayStep,
  gameId: unknown,
  query: PlayQuery,
  games: readonly GameDefinition[] = GAMES,
): true | PlayLocation {
  const game = resolveGame(gameId, games)
  const modeId = game && resolveModeId(game, query.mode)
  if (!game || modeId === undefined) return TOP
  const steps: readonly PlayStep[] = [...selectSteps(game, modeId), 'play']
  const next = nextLocation(game, query)
  // この画面を使わないモード・レベルのないゲーム
  if (!steps.includes(step)) return next
  const isReady = steps.findIndex((other) => other === next.name) >= steps.indexOf(step)
  return isReady ? true : next
}
