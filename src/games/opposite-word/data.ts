import type { OppositeWordLevel, OppositeWordLevelId, WordEntry } from './types'

const word = (text: string, reading: string): WordEntry => ({ text, reading })

/**
 * 反対ことばの組（自作。docs/requirements/opposite-word.md の 5 章）。
 * 追加・差し替えのときは .claude/skills/problem-data/SKILL.md の基準に従い、data.test.ts を通すこと。
 * まちがいの選択肢には、反対とも取れることば（「寒い」に「暖かい」、「高い」に「安い」など）を入れない。
 */
export const OPPOSITE_WORD_LEVELS: Readonly<Record<OppositeWordLevelId, OppositeWordLevel>> = {
  easy: {
    reversible: true,
    pairs: [
      {
        words: [word('大きい', 'おおきい'), word('小さい', 'ちいさい')],
        distractors: [word('赤い', 'あかい'), word('甘い', 'あまい')],
      },
      {
        words: [word('長い', 'ながい'), word('短い', 'みじかい')],
        distractors: [word('白い', 'しろい'), word('甘い', 'あまい')],
      },
      {
        words: [word('高い', 'たかい'), word('低い', 'ひくい')],
        distractors: [word('丸い', 'まるい'), word('辛い', 'からい')],
      },
      {
        words: [word('重い', 'おもい'), word('軽い', 'かるい')],
        distractors: [word('青い', 'あおい'), word('甘い', 'あまい')],
      },
      {
        words: [word('明るい', 'あかるい'), word('暗い', 'くらい')],
        distractors: [word('丸い', 'まるい'), word('辛い', 'からい')],
      },
      {
        words: [word('新しい', 'あたらしい'), word('古い', 'ふるい')],
        distractors: [word('寒い', 'さむい'), word('丸い', 'まるい')],
      },
      {
        words: [word('多い', 'おおい'), word('少ない', 'すくない')],
        distractors: [word('赤い', 'あかい'), word('辛い', 'からい')],
      },
      {
        words: [word('広い', 'ひろい'), word('狭い', 'せまい')],
        distractors: [word('甘い', 'あまい'), word('眠い', 'ねむい')],
      },
      {
        words: [word('太い', 'ふとい'), word('細い', 'ほそい')],
        distractors: [word('甘い', 'あまい'), word('早い', 'はやい')],
      },
      {
        words: [word('強い', 'つよい'), word('弱い', 'よわい')],
        distractors: [word('白い', 'しろい'), word('長い', 'ながい')],
      },
      {
        words: [word('速い', 'はやい'), word('遅い', 'おそい')],
        distractors: [word('丸い', 'まるい'), word('甘い', 'あまい')],
      },
      {
        words: [word('近い', 'ちかい'), word('遠い', 'とおい')],
        distractors: [word('赤い', 'あかい'), word('重い', 'おもい')],
      },
      {
        words: [word('暑い', 'あつい'), word('寒い', 'さむい')],
        distractors: [word('丸い', 'まるい'), word('長い', 'ながい')],
      },
      {
        words: [word('硬い', 'かたい'), word('柔らかい', 'やわらかい')],
        distractors: [word('青い', 'あおい'), word('眠い', 'ねむい')],
      },
      {
        words: [word('深い', 'ふかい'), word('浅い', 'あさい')],
        distractors: [word('赤い', 'あかい'), word('眠い', 'ねむい')],
      },
      {
        words: [word('上', 'うえ'), word('下', 'した')],
        distractors: [word('犬', 'いぬ'), word('水', 'みず')],
      },
      {
        words: [word('右', 'みぎ'), word('左', 'ひだり')],
        distractors: [word('空', 'そら'), word('花', 'はな')],
      },
      {
        words: [word('前', 'まえ'), word('後ろ', 'うしろ')],
        distractors: [word('山', 'やま'), word('水', 'みず')],
      },
      {
        words: [word('外', 'そと'), word('中', 'なか')],
        distractors: [word('朝', 'あさ'), word('花', 'はな')],
      },
      {
        words: [word('朝', 'あさ'), word('夜', 'よる')],
        distractors: [word('山', 'やま'), word('犬', 'いぬ')],
      },
    ],
  },
  normal: {
    reversible: true,
    pairs: [
      {
        words: [word('開ける', 'あける'), word('閉める', 'しめる')],
        distractors: [word('押す', 'おす'), word('運ぶ', 'はこぶ')],
      },
      {
        words: [word('押す', 'おす'), word('引く', 'ひく')],
        distractors: [word('回す', 'まわす'), word('開ける', 'あける')],
      },
      {
        words: [word('立つ', 'たつ'), word('座る', 'すわる')],
        distractors: [word('歩く', 'あるく'), word('走る', 'はしる')],
      },
      {
        words: [word('行く', 'いく'), word('来る', 'くる')],
        distractors: [word('走る', 'はしる'), word('座る', 'すわる')],
      },
      {
        words: [word('入る', 'はいる'), word('出る', 'でる')],
        distractors: [word('座る', 'すわる'), word('見る', 'みる')],
      },
      {
        words: [word('上がる', 'あがる'), word('下がる', 'さがる')],
        distractors: [word('止まる', 'とまる'), word('回る', 'まわる')],
      },
      {
        words: [word('乗る', 'のる'), word('降りる', 'おりる')],
        distractors: [word('歩く', 'あるく'), word('待つ', 'まつ')],
      },
      {
        words: [word('起きる', 'おきる'), word('寝る', 'ねる')],
        distractors: [word('食べる', 'たべる'), word('歩く', 'あるく')],
      },
      {
        words: [word('着る', 'きる'), word('脱ぐ', 'ぬぐ')],
        distractors: [word('洗う', 'あらう'), word('畳む', 'たたむ')],
      },
      {
        words: [word('貸す', 'かす'), word('借りる', 'かりる')],
        distractors: [word('買う', 'かう'), word('使う', 'つかう')],
      },
      {
        words: [word('売る', 'うる'), word('買う', 'かう')],
        distractors: [word('作る', 'つくる'), word('運ぶ', 'はこぶ')],
      },
      {
        words: [word('始まる', 'はじまる'), word('終わる', 'おわる')],
        distractors: [word('急ぐ', 'いそぐ'), word('集まる', 'あつまる')],
      },
      {
        words: [word('笑う', 'わらう'), word('泣く', 'なく')],
        distractors: [word('話す', 'はなす'), word('歌う', 'うたう')],
      },
      {
        words: [word('増える', 'ふえる'), word('減る', 'へる')],
        distractors: [word('並ぶ', 'ならぶ'), word('混ざる', 'まざる')],
      },
      {
        words: [word('勝つ', 'かつ'), word('負ける', 'まける')],
        distractors: [word('走る', 'はしる'), word('投げる', 'なげる')],
      },
      {
        words: [word('拾う', 'ひろう'), word('捨てる', 'すてる')],
        distractors: [word('洗う', 'あらう'), word('運ぶ', 'はこぶ')],
      },
      {
        words: [word('教える', 'おしえる'), word('習う', 'ならう')],
        distractors: [word('書く', 'かく'), word('話す', 'はなす')],
      },
      {
        words: [word('浮く', 'うく'), word('沈む', 'しずむ')],
        distractors: [word('流れる', 'ながれる'), word('泳ぐ', 'およぐ')],
      },
      {
        words: [word('結ぶ', 'むすぶ'), word('ほどく', 'ほどく')],
        distractors: [word('畳む', 'たたむ'), word('運ぶ', 'はこぶ')],
      },
      {
        words: [word('進む', 'すすむ'), word('戻る', 'もどる')],
        distractors: [word('曲がる', 'まがる'), word('走る', 'はしる')],
      },
      {
        words: [word('甘い', 'あまい'), word('辛い', 'からい')],
        distractors: [word('熱い', 'あつい'), word('硬い', 'かたい')],
      },
      {
        words: [word('熱い', 'あつい'), word('冷たい', 'つめたい')],
        distractors: [word('甘い', 'あまい'), word('重い', 'おもい')],
      },
      {
        words: [word('厚い', 'あつい'), word('薄い', 'うすい')],
        distractors: [word('丸い', 'まるい'), word('長い', 'ながい')],
      },
      {
        words: [word('表', 'おもて'), word('裏', 'うら')],
        distractors: [word('横', 'よこ'), word('角', 'かど')],
      },
    ],
  },
  hard: {
    reversible: false,
    pairs: [
      {
        words: [word('増加', 'ぞうか'), word('減少', 'げんしょう')],
        distractors: [word('追加', 'ついか'), word('変化', 'へんか')],
      },
      {
        words: [word('寒い', 'さむい'), word('暑い', 'あつい')],
        distractors: [word('涼しい', 'すずしい'), word('冷たい', 'つめたい')],
      },
      {
        words: [word('入口', 'いりぐち'), word('出口', 'でぐち')],
        distractors: [word('玄関', 'げんかん'), word('窓口', 'まどぐち')],
      },
      {
        words: [word('賛成', 'さんせい'), word('反対', 'はんたい')],
        distractors: [word('同意', 'どうい'), word('相談', 'そうだん')],
      },
      {
        words: [word('出発', 'しゅっぱつ'), word('到着', 'とうちゃく')],
        distractors: [word('出張', 'しゅっちょう'), word('通過', 'つうか')],
      },
      {
        words: [word('全体', 'ぜんたい'), word('部分', 'ぶぶん')],
        distractors: [word('全部', 'ぜんぶ'), word('合計', 'ごうけい')],
      },
      {
        words: [word('原因', 'げんいん'), word('結果', 'けっか')],
        distractors: [word('理由', 'りゆう'), word('方法', 'ほうほう')],
      },
      {
        words: [word('平日', 'へいじつ'), word('休日', 'きゅうじつ')],
        distractors: [word('毎日', 'まいにち'), word('当日', 'とうじつ')],
      },
      {
        words: [word('輸出', 'ゆしゅつ'), word('輸入', 'ゆにゅう')],
        distractors: [word('輸送', 'ゆそう'), word('出荷', 'しゅっか')],
      },
      {
        words: [word('開店', 'かいてん'), word('閉店', 'へいてん')],
        distractors: [word('開始', 'かいし'), word('来店', 'らいてん')],
      },
      {
        words: [word('拡大', 'かくだい'), word('縮小', 'しゅくしょう')],
        distractors: [word('拡張', 'かくちょう'), word('巨大', 'きょだい')],
      },
      {
        words: [word('過去', 'かこ'), word('未来', 'みらい')],
        distractors: [word('歴史', 'れきし'), word('昨日', 'きのう')],
      },
      {
        words: [word('収入', 'しゅうにゅう'), word('支出', 'ししゅつ')],
        distractors: [word('給料', 'きゅうりょう'), word('貯金', 'ちょきん')],
      },
      {
        words: [word('先輩', 'せんぱい'), word('後輩', 'こうはい')],
        distractors: [word('先生', 'せんせい'), word('友人', 'ゆうじん')],
      },
      {
        words: [word('得意', 'とくい'), word('苦手', 'にがて')],
        distractors: [word('上手', 'じょうず'), word('特技', 'とくぎ')],
      },
      {
        words: [word('単純', 'たんじゅん'), word('複雑', 'ふくざつ')],
        distractors: [word('簡単', 'かんたん'), word('純粋', 'じゅんすい')],
      },
      {
        words: [word('直線', 'ちょくせん'), word('曲線', 'きょくせん')],
        distractors: [word('直角', 'ちょっかく'), word('線路', 'せんろ')],
      },
      {
        words: [word('東', 'ひがし'), word('西', 'にし')],
        distractors: [word('南', 'みなみ'), word('北', 'きた')],
      },
      {
        words: [word('冬', 'ふゆ'), word('夏', 'なつ')],
        distractors: [word('春', 'はる'), word('秋', 'あき')],
      },
      {
        words: [word('集合', 'しゅうごう'), word('解散', 'かいさん')],
        distractors: [word('集中', 'しゅうちゅう'), word('会合', 'かいごう')],
      },
      {
        words: [word('義務', 'ぎむ'), word('権利', 'けんり')],
        distractors: [word('責任', 'せきにん'), word('規則', 'きそく')],
      },
      {
        words: [word('満腹', 'まんぷく'), word('空腹', 'くうふく')],
        distractors: [word('満足', 'まんぞく'), word('食事', 'しょくじ')],
      },
      {
        words: [word('延長', 'えんちょう'), word('短縮', 'たんしゅく')],
        distractors: [word('延期', 'えんき'), word('継続', 'けいぞく')],
      },
      {
        words: [word('入学', 'にゅうがく'), word('卒業', 'そつぎょう')],
        distractors: [word('通学', 'つうがく'), word('進学', 'しんがく')],
      },
    ],
  },
}
