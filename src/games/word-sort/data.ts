import type { WordEntry } from './types'

/**
 * 単語リスト（自作。docs/requirements/word-sort.md の 5.3）。
 * レベル（3・4・5 文字）はカードの枚数から自動で決まる（logic.ts の wordsForLevel）。
 * 追加・差し替えのときは .claude/skills/problem-data/SKILL.md の基準に従い、data.test.ts を通すこと。
 */
export const WORDS: readonly WordEntry[] = [
  // ---- 3文字 ----
  { word: 'ごはん', category: 'food' },
  { word: 'いちご', category: 'food' },
  { word: 'たまご', category: 'food' },
  { word: 'ぶどう', category: 'food' },
  { word: 'ぎょうざ', category: 'food' },
  { word: 'さくら', category: 'season' },
  { word: 'もみじ', category: 'season' },
  { word: 'はなび', category: 'season' },
  { word: 'おぼん', category: 'season' },
  { word: 'おせち', category: 'season' },
  { word: 'めがね', category: 'daily' },
  { word: 'ふとん', category: 'daily' },
  { word: 'はさみ', category: 'daily' },
  { word: 'ちゃわん', category: 'daily' },
  { word: 'うちわ', category: 'daily' },
  { word: 'うさぎ', category: 'nature' },
  { word: 'すずめ', category: 'nature' },
  { word: 'つばめ', category: 'nature' },
  { word: 'ほたる', category: 'nature' },
  { word: 'くじら', category: 'nature' },

  // ---- 4文字 ----
  { word: 'だいこん', category: 'food' },
  { word: 'なっとう', category: 'food' },
  { word: 'おにぎり', category: 'food' },
  { word: 'せんべい', category: 'food' },
  { word: 'たくあん', category: 'food' },
  { word: 'たなばた', category: 'season' },
  { word: 'しょうがつ', category: 'season' },
  { word: 'ふうりん', category: 'season' },
  { word: 'もちつき', category: 'season' },
  { word: 'おつきみ', category: 'season' },
  { word: 'てぶくろ', category: 'daily' },
  { word: 'えんぴつ', category: 'daily' },
  { word: 'ざぶとん', category: 'daily' },
  { word: 'はぶらし', category: 'daily' },
  { word: 'ふろしき', category: 'daily' },
  { word: 'ひまわり', category: 'nature' },
  { word: 'たんぽぽ', category: 'nature' },
  { word: 'にわとり', category: 'nature' },
  { word: 'かみなり', category: 'nature' },
  { word: 'みずうみ', category: 'nature' },

  // ---- 5文字 ----
  { word: 'ちゃわんむし', category: 'food' },
  { word: 'ちらしずし', category: 'food' },
  { word: 'さつまいも', category: 'food' },
  { word: 'かしわもち', category: 'food' },
  { word: 'たまごやき', category: 'food' },
  { word: 'ひなまつり', category: 'season' },
  { word: 'こいのぼり', category: 'season' },
  { word: 'ゆきだるま', category: 'season' },
  { word: 'かきごおり', category: 'season' },
  { word: 'おおみそか', category: 'season' },
  { word: 'せんぷうき', category: 'daily' },
  { word: 'つまようじ', category: 'daily' },
  { word: 'せんめんき', category: 'daily' },
  { word: 'すいはんき', category: 'daily' },
  { word: 'れいぞうこ', category: 'daily' },
  { word: 'かたつむり', category: 'nature' },
  { word: 'かぶとむし', category: 'nature' },
  { word: 'きりぎりす', category: 'nature' },
  { word: 'あまのがわ', category: 'nature' },
  { word: 'ほととぎす', category: 'nature' },
]
