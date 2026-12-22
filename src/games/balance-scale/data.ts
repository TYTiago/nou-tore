import type { BalanceItem } from './types'

/**
 * てんびんにのせる物（自作。docs/requirements/balance-scale.md の 5 章）。重いものから順に並べる。
 * 重さはくらべるためのおおよその値（g）。種類や大きさで重さが大きく変わる物（ふね・いし など）は入れない。
 * 追加・差し替えのときは .claude/skills/problem-data/SKILL.md の基準に従い、data.test.ts と logic.test.ts を通すこと。
 */
export const BALANCE_ITEMS: readonly BalanceItem[] = [
  { id: 'train', name: 'きしゃ', emoji: '🚂', weight: 80_000_000 },
  { id: 'elephant', name: 'ぞう', emoji: '🐘', weight: 5_000_000 },
  { id: 'car', name: 'じどうしゃ', emoji: '🚗', weight: 1_200_000 },
  { id: 'cow', name: 'うし', emoji: '🐄', weight: 600_000 },
  { id: 'pig', name: 'ぶた', emoji: '🐖', weight: 110_000 },
  { id: 'bicycle', name: 'じてんしゃ', emoji: '🚲', weight: 18_000 },
  { id: 'dog', name: 'いぬ', emoji: '🐕', weight: 10_000, variable: true },
  { id: 'cat', name: 'ねこ', emoji: '🐈', weight: 4_000 },
  { id: 'rabbit', name: 'うさぎ', emoji: '🐇', weight: 2_000 },
  // かさ・えんぴつは、白黒の記号で出ないようカラー表示の指定（U+FE0F）を付ける
  { id: 'umbrella', name: 'かさ', emoji: '☂️', weight: 400 },
  { id: 'apple', name: 'りんご', emoji: '🍎', weight: 300 },
  { id: 'carrot', name: 'にんじん', emoji: '🥕', weight: 180 },
  { id: 'mandarin', name: 'みかん', emoji: '🍊', weight: 100 },
  { id: 'egg', name: 'たまご', emoji: '🥚', weight: 60 },
  { id: 'glasses', name: 'めがね', emoji: '👓', weight: 30 },
  { id: 'strawberry', name: 'いちご', emoji: '🍓', weight: 20 },
  { id: 'pencil', name: 'えんぴつ', emoji: '✏️', weight: 6 },
  { id: 'maple-leaf', name: 'もみじ', emoji: '🍁', weight: 1 },
  { id: 'butterfly', name: 'ちょうちょ', emoji: '🦋', weight: 0.5 },
]
