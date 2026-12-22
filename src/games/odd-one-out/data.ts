import type { GroupPair, OddOneOutLevelId, WordGroup, WordGroupId } from './types'

/**
 * ことばのグループ（自作。docs/requirements/odd-one-out.md の 5 章）。
 * 追加・差し替えのときは .claude/skills/problem-data/SKILL.md の基準に従い、data.test.ts を通すこと。
 * 別の意味が強いことば（かき・はし など）、どちらの仲間か迷うことば（すいか・いちご など）は入れない。
 */
export const WORD_GROUPS: Readonly<Record<WordGroupId, WordGroup>> = {
  // ---- やさしい・ふつう ----
  fruit: {
    label: 'くだもの',
    words: [
      { text: 'りんご' },
      { text: 'みかん' },
      { text: 'ぶどう' },
      { text: 'もも' },
      { text: 'びわ' },
      { text: 'いちじく' },
      { text: 'さくらんぼ' },
    ],
  },
  vegetable: {
    label: 'やさい',
    words: [
      { text: 'だいこん' },
      { text: 'にんじん' },
      { text: 'きゅうり' },
      { text: 'ごぼう' },
      { text: 'なす' },
      { text: 'はくさい' },
      { text: 'ほうれんそう' },
    ],
  },
  animal: {
    label: 'どうぶつ',
    words: [
      { text: 'いぬ' },
      { text: 'ねこ' },
      { text: 'うし' },
      { text: 'うま' },
      { text: 'うさぎ' },
      { text: 'きつね' },
      { text: 'たぬき' },
    ],
  },
  bird: {
    label: 'とり',
    words: [
      { text: 'すずめ' },
      { text: 'つばめ' },
      { text: 'からす' },
      { text: 'はと' },
      { text: 'うぐいす' },
      { text: 'にわとり' },
      { text: 'ふくろう' },
    ],
  },
  fish: {
    label: 'さかな',
    words: [
      { text: 'さんま' },
      { text: 'いわし' },
      { text: 'まぐろ' },
      { text: 'かつお' },
      { text: 'さば' },
      { text: 'ぶり' },
      { text: 'ひらめ' },
    ],
  },
  insect: {
    label: 'むし',
    words: [
      { text: 'せみ' },
      { text: 'とんぼ' },
      { text: 'ちょうちょ' },
      { text: 'ばった' },
      { text: 'こおろぎ' },
      { text: 'ほたる' },
      { text: 'かぶとむし' },
    ],
  },
  flower: {
    label: 'はな',
    words: [
      { text: 'たんぽぽ' },
      { text: 'あさがお' },
      { text: 'ひまわり' },
      { text: 'すみれ' },
      { text: 'ゆり' },
      { text: 'きく' },
      { text: 'つばき' },
    ],
  },
  kitchen: {
    label: 'だいどころの どうぐ',
    words: [
      { text: 'なべ' },
      { text: 'やかん' },
      { text: 'まないた' },
      { text: 'おたま' },
      { text: 'ざる' },
      { text: 'しゃもじ' },
      { text: 'すりばち' },
    ],
  },
  stationery: {
    label: 'ぶんぼうぐ',
    words: [
      { text: 'えんぴつ' },
      { text: 'けしごむ' },
      { text: 'ものさし' },
      { text: 'ふで' },
      { text: 'すずり' },
      { text: 'したじき' },
      { text: 'ふでばこ' },
    ],
  },
  clothes: {
    label: 'きるもの',
    words: [
      { text: 'きもの' },
      { text: 'ゆかた' },
      { text: 'はおり' },
      { text: 'せびろ' },
      { text: 'もんぺ' },
      { text: 'じんべい' },
      { text: 'かっぽうぎ' },
    ],
  },
  vehicle: {
    label: 'のりもの',
    words: [
      { text: 'でんしゃ' },
      { text: 'じどうしゃ' },
      { text: 'じてんしゃ' },
      { text: 'さんりんしゃ' },
      { text: 'ふね' },
      { text: 'ひこうき' },
      { text: 'きしゃ' },
    ],
  },

  // ---- むずかしい：季節（kind は、別の見方で答えが 2 通りになる問題を除くため） ----
  spring: {
    label: 'はるの もの',
    words: [
      { text: 'さくら', kind: 'plant' },
      { text: 'たんぽぽ', kind: 'plant' },
      { text: 'つくし', kind: 'plant' },
      { text: 'うぐいす', kind: 'creature' },
      { text: 'ひなまつり', kind: 'event' },
      { text: 'にゅうがくしき', kind: 'event' },
    ],
  },
  summer: {
    label: 'なつの もの',
    words: [
      { text: 'ひまわり', kind: 'plant' },
      { text: 'あさがお', kind: 'plant' },
      { text: 'せみ', kind: 'creature' },
      { text: 'ほたる', kind: 'creature' },
      { text: 'うちわ', kind: 'thing' },
      { text: 'ふうりん', kind: 'thing' },
    ],
  },
  autumn: {
    label: 'あきの もの',
    words: [
      { text: 'もみじ', kind: 'plant' },
      { text: 'どんぐり', kind: 'plant' },
      { text: 'まつたけ', kind: 'plant' },
      { text: 'こおろぎ', kind: 'creature' },
      { text: 'すずむし', kind: 'creature' },
      { text: 'おつきみ', kind: 'event' },
    ],
  },
  winter: {
    label: 'ふゆの もの',
    words: [
      { text: 'しょうがつ', kind: 'event' },
      { text: 'おおみそか', kind: 'event' },
      { text: 'こたつ', kind: 'thing' },
      { text: 'ゆたんぽ', kind: 'thing' },
      { text: 'ゆきだるま', kind: 'thing' },
      { text: 'つらら', kind: 'thing' },
    ],
  },

  // ---- むずかしい：場所・育ち方・使いみち ----
  'sea-animal': {
    label: 'うみの どうぶつ',
    words: [
      { text: 'くじら' },
      { text: 'いるか' },
      { text: 'あざらし' },
      { text: 'せいうち' },
      { text: 'とど' },
      { text: 'らっこ' },
    ],
  },
  'mountain-animal': {
    label: 'やまの どうぶつ',
    words: [
      { text: 'くま' },
      { text: 'しか' },
      { text: 'いのしし' },
      { text: 'さる' },
      { text: 'りす' },
      { text: 'たぬき' },
    ],
  },
  'root-vegetable': {
    label: 'つちの なかの やさい',
    words: [
      { text: 'だいこん' },
      { text: 'にんじん' },
      { text: 'ごぼう' },
      { text: 'れんこん' },
      { text: 'さつまいも' },
      { text: 'さといも' },
    ],
  },
  'above-ground-vegetable': {
    label: 'つちの うえの やさい',
    words: [
      { text: 'きゅうり' },
      { text: 'なす' },
      { text: 'かぼちゃ' },
      { text: 'はくさい' },
      { text: 'ほうれんそう' },
      { text: 'きゃべつ' },
    ],
  },
  cleaning: {
    label: 'そうじの どうぐ',
    words: [
      { text: 'ほうき' },
      { text: 'ちりとり' },
      { text: 'ぞうきん' },
      { text: 'はたき' },
      { text: 'ばけつ' },
      { text: 'たわし' },
    ],
  },
  sewing: {
    label: 'さいほうの どうぐ',
    words: [
      { text: 'まちばり' },
      { text: 'ゆびぬき' },
      { text: 'いとまき' },
      { text: 'はりやま' },
      { text: 'ぬいいと' },
      { text: 'しつけいと' },
    ],
  },
}

/** レベルごとの組み合わせ。どちらを仲間の側にしてもよい */
export const LEVEL_PAIRS: Readonly<Record<OddOneOutLevelId, readonly GroupPair[]>> = {
  // まったくちがう種類。くだもの・やさい と だいどころの どうぐ は「料理」でつながって見えるため組み合わせない
  easy: [
    ['fruit', 'stationery'],
    ['fruit', 'clothes'],
    ['fruit', 'vehicle'],
    ['vegetable', 'stationery'],
    ['vegetable', 'clothes'],
    ['vegetable', 'vehicle'],
    ['animal', 'kitchen'],
    ['animal', 'stationery'],
    ['animal', 'clothes'],
    ['animal', 'vehicle'],
    ['flower', 'kitchen'],
    ['flower', 'stationery'],
    ['flower', 'clothes'],
    ['flower', 'vehicle'],
  ],
  // 近い種類
  normal: [
    ['fruit', 'vegetable'],
    ['fruit', 'flower'],
    ['animal', 'bird'],
    ['animal', 'fish'],
    ['animal', 'insect'],
    ['bird', 'fish'],
    ['bird', 'insect'],
    ['fish', 'insect'],
    ['kitchen', 'stationery'],
  ],
  // 季節・場所・使いみち
  hard: [
    ['spring', 'summer'],
    ['spring', 'autumn'],
    ['spring', 'winter'],
    ['summer', 'autumn'],
    ['summer', 'winter'],
    ['autumn', 'winter'],
    ['sea-animal', 'mountain-animal'],
    ['root-vegetable', 'above-ground-vegetable'],
    ['cleaning', 'sewing'],
  ],
}
