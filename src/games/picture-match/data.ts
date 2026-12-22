import type { PictureItem } from './types'

/**
 * カードの絵（自作の一覧。docs/requirements/picture-match.md の 5 章）。
 * 名前は、スマートフォンの小さいカードでも 1 行に入るよう 3 文字までにする。
 * 追加・差し替えのときは .claude/skills/problem-data/SKILL.md の基準に従い、data.test.ts を通すこと。
 */
export const PICTURE_ITEMS: readonly PictureItem[] = [
  { id: 'apple', name: 'りんご', emoji: '🍎' },
  { id: 'mandarin', name: 'みかん', emoji: '🍊' },
  { id: 'grapes', name: 'ぶどう', emoji: '🍇' },
  { id: 'peach', name: 'もも', emoji: '🍑' },
  { id: 'eggplant', name: 'なす', emoji: '🍆' },
  { id: 'dog', name: 'いぬ', emoji: '🐶' },
  { id: 'cat', name: 'ねこ', emoji: '🐱' },
  { id: 'rabbit', name: 'うさぎ', emoji: '🐰' },
  { id: 'elephant', name: 'ぞう', emoji: '🐘' },
  { id: 'cow', name: 'うし', emoji: '🐮' },
  { id: 'fish', name: 'さかな', emoji: '🐟' },
  { id: 'turtle', name: 'かめ', emoji: '🐢' },
  // かさ・はさみは、白黒の記号で出ないようカラー表示の指定（U+FE0F）を付ける
  { id: 'umbrella', name: 'かさ', emoji: '☂️' },
  { id: 'glasses', name: 'めがね', emoji: '👓' },
  { id: 'clock', name: 'とけい', emoji: '⏰' },
  { id: 'hat', name: 'ぼうし', emoji: '👒' },
  { id: 'shoes', name: 'くつ', emoji: '👟' },
  { id: 'key', name: 'かぎ', emoji: '🔑' },
  { id: 'scissors', name: 'はさみ', emoji: '✂️' },
  { id: 'car', name: 'くるま', emoji: '🚗' },
  { id: 'ship', name: 'ふね', emoji: '🚢' },
  { id: 'cherry-blossom', name: 'さくら', emoji: '🌸' },
]

/** 見まちがえやすいので、1 問の中に一緒に出さない絵の組（ID） */
export const CONFLICTING_PAIRS: readonly (readonly [string, string])[] = [
  // 丸いくだものどうし
  ['apple', 'mandarin'],
  ['apple', 'peach'],
  // 同じ桃色
  ['peach', 'cherry-blossom'],
  // 正面を向いた動物の顔どうし
  ['dog', 'cat'],
  ['dog', 'cow'],
  ['cat', 'rabbit'],
]
