import type { ShiritoriPuzzle } from './types'

/** ボタンに使う清音と「ん」（五十音順）。「を」は使わない */
export const PLAIN_LETTERS: readonly string[] = [
  ...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん',
]

/** ボタンに使う濁音（五十音順）。「じ」「ず」と同じ音で迷う「ぢ」「づ」は使わない */
export const VOICED_LETTERS: readonly string[] = [...'がぎぐげござじずぜぞだでどばびぶべぼ']

/**
 * しりとりの組（自作。docs/requirements/shiritori.md 5.2）。
 * excludedLetters の上のコメントは、その文字を □ に入れるとできることば
 */
export const PUZZLES: readonly ShiritoriPuzzle[] = [
  // きがね
  { previous: 'たぬき', word: 'きつね', next: 'ねこ', excludedLetters: ['が'] },
  // さわら
  { previous: 'くさ', word: 'さくら', next: 'らっぱ', excludedLetters: ['わ'] },
  // うなぎ・うわぎ・うすぎ・うつぎ・うぶぎ
  {
    previous: 'ぶどう',
    word: 'うさぎ',
    next: 'ぎょうざ',
    excludedLetters: ['な', 'わ', 'す', 'つ', 'ぶ'],
  },
  // するめ・すすめ・すくめ・すぼめ・すじめ・すがめ
  {
    previous: 'なす',
    word: 'すずめ',
    next: 'めだか',
    excludedLetters: ['る', 'す', 'く', 'ぼ', 'じ', 'が'],
  },
  // つとめ・つかめ・つぼめ・つよめ・つぎめ・つけめ・つりめ・つまめ
  {
    previous: 'まつ',
    word: 'つばめ',
    next: 'めじろ',
    excludedLetters: ['と', 'か', 'ぼ', 'よ', 'ぎ', 'け', 'り', 'ま'],
  },
  { previous: 'うめ', word: 'めがね', next: 'ねぎ', excludedLetters: [] },
  { previous: 'いと', word: 'とんぼ', next: 'ぼうし', excludedLetters: [] },
  // こべつ・こけつ・こてつ・こいつ・こしつ・こぶつ・こまつ
  {
    previous: 'たこ',
    word: 'こたつ',
    next: 'つくえ',
    excludedLetters: ['べ', 'け', 'て', 'い', 'し', 'ぶ', 'ま'],
  },
  { previous: 'はは', word: 'はなび', next: 'びわ', excludedLetters: [] },
  // もうじ・もくじ・もんじ
  { previous: 'もも', word: 'もみじ', next: 'じしゃく', excludedLetters: ['う', 'く', 'ん'] },
  // いなご・いんご・いさご
  { previous: 'たい', word: 'いちご', next: 'ごま', excludedLetters: ['な', 'ん', 'さ'] },
  // たんご・たなご・たいご
  { previous: 'ふた', word: 'たまご', next: 'ごぼう', excludedLetters: ['ん', 'な', 'い'] },
  { previous: 'きく', word: 'くじら', next: 'らくだ', excludedLetters: [] },
  // うきわ・うつわ・うでわ・うらわ
  { previous: 'ぞう', word: 'うちわ', next: 'わに', excludedLetters: ['き', 'つ', 'で', 'ら'] },
  // はずみ・はがみ・はなみ・はげみ・はばみ・はやみ
  {
    previous: 'いろは',
    word: 'はさみ',
    next: 'みみ',
    excludedLetters: ['ず', 'が', 'な', 'げ', 'ば', 'や'],
  },
  // おもち・おうち・おんち・おくち・おたち・おまち・おちち・おはち
  {
    previous: 'しお',
    word: 'おせち',
    next: 'ちくわ',
    excludedLetters: ['も', 'う', 'ん', 'く', 'た', 'ま', 'ち', 'は'],
  },
  // さんみ
  { previous: 'かさ', word: 'さしみ', next: 'みそ', excludedLetters: ['ん'] },
  { previous: 'おと', word: 'とうふ', next: 'ふね', excludedLetters: [] },
  // わため・わけめ・われめ・わきめ・わりめ
  {
    previous: 'にわ',
    word: 'わかめ',
    next: 'めいし',
    excludedLetters: ['た', 'け', 'れ', 'き', 'り'],
  },
  // すみか・すんか・すずか・するか
  { previous: 'いす', word: 'すいか', next: 'かめ', excludedLetters: ['み', 'ん', 'ず', 'る'] },
  // きのこ・きんこ・きりこ・きばこ
  { previous: 'ゆき', word: 'きなこ', next: 'こま', excludedLetters: ['の', 'ん', 'り', 'ば'] },
  // まだら・まばら
  { previous: 'くま', word: 'まくら', next: 'らっこ', excludedLetters: ['だ', 'ば'] },
  { previous: 'さいふ', word: 'ふすま', next: 'まつり', excludedLetters: [] },
  // ひみこ
  { previous: 'あさひ', word: 'ひよこ', next: 'こい', excludedLetters: ['み'] },
  { previous: 'らくだ', word: 'だるま', next: 'まめ', excludedLetters: [] },
  // すだれ・すぐれ・すたれ・すかれ
  {
    previous: 'からす',
    word: 'すみれ',
    next: 'れいぞうこ',
    excludedLetters: ['だ', 'ぐ', 'た', 'か'],
  },
  { previous: 'いか', word: 'かつお', next: 'おに', excludedLetters: [] },
  // やつぎ
  { previous: 'おや', word: 'やなぎ', next: 'ぎんが', excludedLetters: ['つ'] },
  // わらび
  { previous: 'いわ', word: 'わさび', next: 'びょうぶ', excludedLetters: ['ら'] },
  // こうぶ・ころぶ・こくぶ
  { previous: 'ねこ', word: 'こんぶ', next: 'ぶた', excludedLetters: ['う', 'ろ', 'く'] },
]
