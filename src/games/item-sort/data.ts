import type { CategoryId, CategorySet, ItemEntry, ItemId, ItemPair } from './types'

/** 品物の一覧（自作。docs/requirements/item-sort.md の 5 章）。2 つの種類に入る物は入れない */
export const ITEMS: Readonly<Record<ItemId, ItemEntry>> = {
  apple: { name: 'りんご', category: 'fruit' },
  mandarin: { name: 'みかん', category: 'fruit' },
  grapes: { name: 'ぶどう', category: 'fruit' },
  peach: { name: 'もも', category: 'fruit' },
  cherry: { name: 'さくらんぼ', category: 'fruit' },
  radish: { name: 'だいこん', category: 'vegetable' },
  carrot: { name: 'にんじん', category: 'vegetable' },
  cucumber: { name: 'きゅうり', category: 'vegetable' },
  eggplant: { name: 'なす', category: 'vegetable' },
  pumpkin: { name: 'かぼちゃ', category: 'vegetable' },
  sakura: { name: 'さくら', category: 'flower' },
  sunflower: { name: 'ひまわり', category: 'flower' },
  'morning-glory': { name: 'あさがお', category: 'flower' },
  dandelion: { name: 'たんぽぽ', category: 'flower' },
  screw: { name: 'ねじ', category: 'part' },
  gear: { name: 'はぐるま', category: 'part' },
  spring: { name: 'ばね', category: 'part' },
  pencil: { name: 'えんぴつ', category: 'stationery' },
  eraser: { name: 'けしごむ', category: 'stationery' },
  ruler: { name: 'ものさし', category: 'stationery' },
  brush: { name: 'ふで', category: 'stationery' },
  'rice-bowl': { name: 'ちゃわん', category: 'tableware' },
  'soup-bowl': { name: 'おわん', category: 'tableware' },
  plate: { name: 'さら', category: 'tableware' },
  teacup: { name: 'ゆのみ', category: 'tableware' },
  hammer: { name: 'かなづち', category: 'carpentry' },
  saw: { name: 'のこぎり', category: 'carpentry' },
  screwdriver: { name: 'ねじまわし', category: 'carpentry' },
  plane: { name: 'かんな', category: 'carpentry' },
  pot: { name: 'なべ', category: 'cooking' },
  kettle: { name: 'やかん', category: 'cooking' },
  'cutting-board': { name: 'まないた', category: 'cooking' },
  ladle: { name: 'おたま', category: 'cooking' },
  broom: { name: 'ほうき', category: 'cleaning' },
  dustpan: { name: 'ちりとり', category: 'cleaning' },
  bucket: { name: 'ばけつ', category: 'cleaning' },
  'floor-cloth': { name: 'ぞうきん', category: 'cleaning' },
}

/** 貼り紙に書く種類の名前。大きく 1 行で書けるよう 5 文字以内（だいく・りょうり・そうじは「〜の どうぐ」の意味） */
export const CATEGORY_LABELS: Readonly<Record<CategoryId, string>> = {
  fruit: 'くだもの',
  vegetable: 'やさい',
  flower: 'はな',
  part: 'ぶひん',
  stationery: 'ぶんぼうぐ',
  tableware: 'しょっき',
  carpentry: 'だいく',
  cooking: 'りょうり',
  cleaning: 'そうじ',
}

/** やさしいで使う 2 つの物。形がはっきりちがう組だけにする */
export const EASY_PAIRS: readonly ItemPair[] = [
  ['screw', 'gear'],
  ['gear', 'spring'],
  ['hammer', 'saw'],
  ['broom', 'bucket'],
  ['pencil', 'eraser'],
  ['apple', 'grapes'],
  ['peach', 'cherry'],
  ['mandarin', 'cucumber'],
  ['radish', 'pumpkin'],
  ['carrot', 'eggplant'],
  ['sakura', 'sunflower'],
  ['rice-bowl', 'kettle'],
  ['plate', 'teacup'],
  ['pot', 'ladle'],
  ['brush', 'ruler'],
]

/** ふつうで使う種類の組。遠い種類 5 つから 3 つを選ぶ 10 通り */
export const NORMAL_CATEGORY_SETS: readonly CategorySet[] = [
  ['fruit', 'part', 'stationery'],
  ['fruit', 'part', 'tableware'],
  ['fruit', 'part', 'cleaning'],
  ['fruit', 'stationery', 'tableware'],
  ['fruit', 'stationery', 'cleaning'],
  ['fruit', 'tableware', 'cleaning'],
  ['part', 'stationery', 'tableware'],
  ['part', 'stationery', 'cleaning'],
  ['part', 'tableware', 'cleaning'],
  ['stationery', 'tableware', 'cleaning'],
]

/**
 * むずかしいで使う種類の組。近い種類どうし。
 * ぶんぼうぐ と だいく は一緒にしない（えんぴつ・ものさしは大工仕事でも使い、答えに迷うため）
 */
export const HARD_CATEGORY_SETS: readonly CategorySet[] = [
  ['fruit', 'vegetable', 'flower'],
  ['part', 'carpentry', 'cleaning'],
  ['tableware', 'cooking', 'cleaning'],
  ['stationery', 'tableware', 'cooking'],
]
