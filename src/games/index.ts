import type { GameDefinition } from '@/types/game'
import { addSubGame } from './add-sub'
import { balanceScaleGame } from './balance-scale'
import { boxCountGame } from './box-count'
import { calcSignGame } from './calc-sign'
import { clockReadingGame } from './clock-reading'
import { dotCopyGame } from './dot-copy'
import { itemSortGame } from './item-sort'
import { jankenGame } from './janken'
import { mazeGame } from './maze'
import { moneyCalcGame } from './money-calc'
import { numberTouchGame } from './number-touch'
import { oddOneOutGame } from './odd-one-out'
import { oppositeWordGame } from './opposite-word'
import { orderMemoryGame } from './order-memory'
import { pictureMatchGame } from './picture-match'
import { randomMixGame } from './random-mix'
import { shapePuzzleGame } from './shape-puzzle'
import { shiritoriGame } from './shiritori'
import { spotTheDifferenceGame } from './spot-the-difference'
import { wordSortGame } from './word-sort'

/** 出題数の選択肢（ゲームの定義で questionCounts を省略したとき） */
export const DEFAULT_QUESTION_COUNTS: readonly number[] = [5, 10, 15]

/** 結果の言葉（ゲームの定義で scoreLabel を省略したとき） */
export const DEFAULT_SCORE_LABEL = '正解'

/**
 * ゲームの一覧。ここに追加するとトップ画面などに自動で表示される（並び順 = 表示順）。
 * 追加の手順は .claude/skills/add-game/SKILL.md を参照。
 */
export const GAMES: readonly GameDefinition[] = [
  randomMixGame,
  addSubGame,
  wordSortGame,
  shiritoriGame,
  spotTheDifferenceGame,
  shapePuzzleGame,
  mazeGame,
  jankenGame,
  boxCountGame,
  pictureMatchGame,
  numberTouchGame,
  calcSignGame,
  clockReadingGame,
  orderMemoryGame,
  dotCopyGame,
  moneyCalcGame,
  oddOneOutGame,
  balanceScaleGame,
  oppositeWordGame,
  itemSortGame,
]
