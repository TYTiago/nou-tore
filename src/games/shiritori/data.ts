import type { ShiritoriPuzzle } from './types'

/** ボタンに使う清音と「ん」（五十音順）。「を」は使わない */
export const PLAIN_LETTERS: readonly string[] = [
  ...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん',
]

/** ボタンに使う濁音（五十音順）。「じ」「ず」と同じ音で迷う「ぢ」「づ」は使わない */
export const VOICED_LETTERS: readonly string[] = [...'がぎぐげござじずぜぞだでどばびぶべぼ']

/**
 * しりとりの組（自作。docs/requirements/shiritori.md 5.2）。
 * excludedLetters の後ろのコメントは、その文字を □ に入れるとできることば
 */
export const PUZZLES: readonly ShiritoriPuzzle[] = [
  { previous: 'たぬき', word: 'きつね', next: 'ねこ', excludedLetters: ['が'] }, // きがね
  { previous: 'くさ', word: 'さくら', next: 'らっぱ', excludedLetters: ['わ'] }, // さわら
  { previous: 'ぶどう', word: 'うさぎ', next: 'ぎょうざ', excludedLetters: ['な', 'わ'] }, // うなぎ・うわぎ
  { previous: 'なす', word: 'すずめ', next: 'めだか', excludedLetters: ['る', 'す'] }, // するめ・すすめ
  { previous: 'まつ', word: 'つばめ', next: 'めじろ', excludedLetters: ['と', 'か', 'ぼ'] }, // つとめ・つかめ・つぼめ
  { previous: 'うめ', word: 'めがね', next: 'ねぎ', excludedLetters: [] },
  { previous: 'いと', word: 'とんぼ', next: 'ぼうし', excludedLetters: [] },
  { previous: 'たこ', word: 'こたつ', next: 'つくえ', excludedLetters: ['べ', 'け', 'て', 'い'] }, // こべつ・こけつ・こてつ・こいつ
  { previous: 'はは', word: 'はなび', next: 'びわ', excludedLetters: [] },
  { previous: 'もも', word: 'もみじ', next: 'じしゃく', excludedLetters: ['う'] }, // もうじ
  { previous: 'たい', word: 'いちご', next: 'ごま', excludedLetters: ['な', 'ん'] }, // いなご・いんご
  { previous: 'ふた', word: 'たまご', next: 'ごぼう', excludedLetters: ['ん', 'な'] }, // たんご・たなご
  { previous: 'きく', word: 'くじら', next: 'らくだ', excludedLetters: [] },
  { previous: 'ぞう', word: 'うちわ', next: 'わに', excludedLetters: ['き', 'つ'] }, // うきわ・うつわ
  { previous: 'いろは', word: 'はさみ', next: 'みみ', excludedLetters: ['ず', 'が'] }, // はずみ・はがみ
  { previous: 'しお', word: 'おせち', next: 'ちくわ', excludedLetters: ['も', 'う'] }, // おもち・おうち
  { previous: 'かさ', word: 'さしみ', next: 'みそ', excludedLetters: [] },
  { previous: 'おと', word: 'とうふ', next: 'ふね', excludedLetters: [] },
  { previous: 'にわ', word: 'わかめ', next: 'めいし', excludedLetters: ['た'] }, // わため
  { previous: 'いす', word: 'すいか', next: 'かめ', excludedLetters: ['み'] }, // すみか
  { previous: 'ゆき', word: 'きなこ', next: 'こま', excludedLetters: ['の'] }, // きのこ
  { previous: 'くま', word: 'まくら', next: 'らっこ', excludedLetters: ['だ', 'ば'] }, // まだら・まばら
  { previous: 'さいふ', word: 'ふすま', next: 'まつり', excludedLetters: [] },
  { previous: 'あさひ', word: 'ひよこ', next: 'こい', excludedLetters: [] },
  { previous: 'らくだ', word: 'だるま', next: 'まめ', excludedLetters: [] },
  { previous: 'からす', word: 'すみれ', next: 'れいぞうこ', excludedLetters: ['だ', 'ぐ', 'た'] }, // すだれ・すぐれ・すたれ
  { previous: 'いか', word: 'かつお', next: 'おに', excludedLetters: [] },
  { previous: 'おや', word: 'やなぎ', next: 'ぎんが', excludedLetters: [] },
  { previous: 'いわ', word: 'わさび', next: 'びょうぶ', excludedLetters: ['ら'] }, // わらび
  { previous: 'ねこ', word: 'こんぶ', next: 'ぶた', excludedLetters: ['う', 'ろ'] }, // こうぶ・ころぶ
]
