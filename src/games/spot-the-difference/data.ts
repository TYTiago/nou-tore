import type { SpotPuzzle } from './types'

/**
 * まちがいさがしの絵の組（各レベル 6 組）。絵はユーザーが Gemini の画像生成で作ったもの（docs/licenses.md）。
 * 元の画像（1 まいに A・B が並んだ 1344×756 の JPEG。リポジトリの外で保管）から A・B のパネルを同じ大きさで切り出した。
 * 各組のコメントは切り出した範囲（元の画像の px。B は A を右へずらした所）。
 * area は切り出した画像の幅・高さに対する割合。ちがいの並びと label は docs/requirements/spot-the-difference.md の 10 章
 */
export const PUZZLES = [
  // 元：easy/1.jpeg A x34 y159 w628 h574、B は x+648
  {
    id: 'easy-1',
    level: 'easy',
    scene: '和室でお茶とおだんご',
    imageA: 'img/spot-the-difference/easy/1-a.webp',
    imageB: 'img/spot-the-difference/easy/1-b.webp',
    width: 628,
    height: 574,
    differences: [
      {
        id: 'cat',
        label: '縁側のねこ：A は丸まって眠っている ↔ B は起きてお座りしている',
        area: { x: 0.354, y: 0.497, width: 0.127, height: 0.134 },
      },
      {
        id: 'teapot',
        label: 'テーブルの上の急須：A は緑色 ↔ B は赤茶色',
        area: { x: 0.482, y: 0.659, width: 0.135, height: 0.087 },
      },
      {
        id: 'flower',
        label: '床の間の花びんの花：A は赤い花 ↔ B は黄色い花',
        area: { x: 0.857, y: 0.462, width: 0.08, height: 0.152 },
      },
    ],
  },
  // 元：easy/2.jpeg A x35 y173 w622 h560、B は x+652
  {
    id: 'easy-2',
    level: 'easy',
    scene: 'キッチンでクッキー作り',
    imageA: 'img/spot-the-difference/easy/2-a.webp',
    imageB: 'img/spot-the-difference/easy/2-b.webp',
    width: 622,
    height: 560,
    differences: [
      {
        id: 'cat',
        label: '足元のねこ：A は座って見上げている ↔ B は丸まって眠っている',
        area: { x: 0.699, y: 0.711, width: 0.22, height: 0.257 },
      },
      {
        id: 'flower',
        label: '窓辺の植木鉢の花：A は赤い花 ↔ B は黄色い花',
        area: { x: 0.732, y: 0.218, width: 0.117, height: 0.189 },
      },
      {
        id: 'towel',
        label: '棚に掛かっている布巾：A は赤のチェック柄 ↔ B は緑のチェック柄',
        area: { x: 0.201, y: 0.175, width: 0.108, height: 0.146 },
      },
    ],
  },
  // 元：easy/3.jpeg A x23 y148 w641 h586、B は x+657
  {
    id: 'easy-3',
    level: 'easy',
    scene: 'こたつでひと休み',
    imageA: 'img/spot-the-difference/easy/3-a.webp',
    imageB: 'img/spot-the-difference/easy/3-b.webp',
    width: 641,
    height: 586,
    differences: [
      {
        id: 'cat',
        label: '足元のねこ：A は丸まって眠っている ↔ B は起きてお座りしている',
        area: { x: 0.137, y: 0.72, width: 0.246, height: 0.239 },
      },
      {
        id: 'mikan',
        label: 'こたつの上のみかん：A は 3 こ ↔ B は 1 こ',
        area: { x: 0.431, y: 0.601, width: 0.137, height: 0.09 },
      },
      {
        id: 'calendar',
        label: '柱のカレンダーの絵：A は富士山 ↔ B はお花',
        area: { x: 0.814, y: 0.273, width: 0.094, height: 0.166 },
      },
    ],
  },
  // 元：easy/4.jpeg A x35 y158 w624 h563、B は x+650
  {
    id: 'easy-4',
    level: 'easy',
    scene: '縁側で将棋とお茶',
    imageA: 'img/spot-the-difference/easy/4-a.webp',
    imageB: 'img/spot-the-difference/easy/4-b.webp',
    width: 624,
    height: 563,
    differences: [
      {
        id: 'cat',
        label: '縁側のねこ：A は丸まって眠っている ↔ B は起きてお座りしている',
        area: { x: 0.024, y: 0.551, width: 0.204, height: 0.217 },
      },
      {
        id: 'teapot',
        label: 'テーブルの上の急須：A は緑色 ↔ B は茶色',
        area: { x: 0.585, y: 0.696, width: 0.096, height: 0.082 },
      },
      {
        id: 'flower',
        label: '床の間の花びんの花：A は赤い花が 3 つ ↔ B は黄色い花が 2 つ',
        area: { x: 0.817, y: 0.245, width: 0.125, height: 0.142 },
      },
    ],
  },
  // 元：easy/5.jpeg A x36 y155 w623 h566、B は x+649
  {
    id: 'easy-5',
    level: 'easy',
    scene: 'お家でカラオケ',
    imageA: 'img/spot-the-difference/easy/5-a.webp',
    imageB: 'img/spot-the-difference/easy/5-b.webp',
    width: 623,
    height: 566,
    differences: [
      {
        id: 'cat',
        label: '足元のねこ：A はお座りして見上げている ↔ B はクッションの上で丸まって眠っている',
        area: { x: 0.738, y: 0.716, width: 0.241, height: 0.26 },
      },
      {
        id: 'teapot',
        label: 'テーブルの上の急須：A は赤茶色 ↔ B は紺色',
        area: { x: 0.498, y: 0.677, width: 0.12, height: 0.122 },
      },
      {
        id: 'flower',
        label: '右奥の棚の上の花びん：A はピンク色の花が 3 つ ↔ B は黄色い花が 2 つ',
        area: { x: 0.875, y: 0.244, width: 0.104, height: 0.131 },
      },
      {
        id: 'shelf',
        label: '右の本棚の下の段：A は観葉植物の鉢 ↔ B は本が並んでいる',
        area: { x: 0.859, y: 0.565, width: 0.101, height: 0.133 },
      },
      {
        id: 'slippers',
        label: 'おばあさんのスリッパ：A はピンク色 ↔ B はうす紫色',
        area: { x: 0.602, y: 0.857, width: 0.096, height: 0.071 },
      },
    ],
  },
  // 元：easy/6.jpeg A x23 y164 w641 h569、B は x+657
  {
    id: 'easy-6',
    level: 'easy',
    scene: 'お庭で焼き芋',
    imageA: 'img/spot-the-difference/easy/6-a.webp',
    imageB: 'img/spot-the-difference/easy/6-b.webp',
    width: 641,
    height: 569,
    differences: [
      {
        id: 'dog',
        label: '足元の柴犬：A は伏せて顔を上げている ↔ B はござの上で丸まって眠っている',
        area: { x: 0.034, y: 0.707, width: 0.384, height: 0.281 },
      },
      {
        id: 'teapot',
        label: 'テーブルの上の急須：A は赤 ↔ B は紺色',
        area: { x: 0.668, y: 0.589, width: 0.125, height: 0.111 },
      },
      {
        id: 'basket',
        label: 'ベンチの上のかごの中身：A は焼き芋が 3 本 ↔ B は 1 本',
        area: { x: 0.078, y: 0.554, width: 0.156, height: 0.114 },
      },
    ],
  },
  // 元：normal/1.jpeg A x32 y168 w629 h564、B は x+651
  {
    id: 'normal-1',
    level: 'normal',
    scene: '家庭菜園',
    imageA: 'img/spot-the-difference/normal/1-a.webp',
    imageB: 'img/spot-the-difference/normal/1-b.webp',
    width: 629,
    height: 564,
    differences: [
      {
        id: 'watering-can',
        label: '物置の前のじょうろ：A は青 ↔ B は黄色',
        area: { x: 0.035, y: 0.553, width: 0.153, height: 0.138 },
      },
      {
        id: 'sparrow',
        label: '柵の上の小鳥：A はとまっている ↔ B はいない',
        area: { x: 0.477, y: 0.31, width: 0.083, height: 0.083 },
      },
      {
        id: 'scarecrow-hat',
        label: 'かかしの帽子：A は麦わら帽子 ↔ B は青い帽子',
        area: { x: 0.827, y: 0.301, width: 0.114, height: 0.082 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.79, y: 0.706, width: 0.124, height: 0.096 },
      },
      {
        id: 'basket',
        label: '手前のかごの中身：A はにんじん ↔ B はだいこん',
        area: { x: 0.533, y: 0.741, width: 0.227, height: 0.142 },
      },
    ],
  },
  // 元：normal/2.jpeg A x24 y149 w639 h585、B は x+657
  {
    id: 'normal-2',
    level: 'normal',
    scene: '満開の桜の下でピクニック',
    imageA: 'img/spot-the-difference/normal/2-a.webp',
    imageB: 'img/spot-the-difference/normal/2-b.webp',
    width: 639,
    height: 585,
    differences: [
      {
        id: 'sheet',
        label: '敷物の色：A は赤と白のチェック ↔ B は青と白のチェック',
        area: { x: 0.059, y: 0.732, width: 0.886, height: 0.246 },
      },
      {
        id: 'bottle',
        label: '水筒の色：A は黄色 ↔ B は緑色',
        area: { x: 0.465, y: 0.602, width: 0.08, height: 0.164 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.759, y: 0.749, width: 0.122, height: 0.109 },
      },
      {
        id: 'heron',
        label: '奥の木の橋の上のサギ：A はとまっている ↔ B はいない',
        area: { x: 0.524, y: 0.325, width: 0.078, height: 0.099 },
      },
      {
        id: 'bike-basket',
        label: '自転車の前かごの中身：A は丸めた赤い布 ↔ B は黄色いお花',
        area: { x: 0.11, y: 0.444, width: 0.106, height: 0.123 },
      },
    ],
  },
  // 元：normal/3.jpeg A x34 y174 w621 h549、B は x+655
  {
    id: 'normal-3',
    level: 'normal',
    scene: '秋の公園で紅葉散歩',
    imageA: 'img/spot-the-difference/normal/3-a.webp',
    imageB: 'img/spot-the-difference/normal/3-b.webp',
    width: 621,
    height: 549,
    differences: [
      {
        id: 'muffler',
        label: 'おばあさんのマフラー：A は赤 ↔ B は黄色',
        area: { x: 0.225, y: 0.459, width: 0.116, height: 0.157 },
      },
      {
        id: 'sign',
        label: '案内看板の文字：A は「もみじの道」 ↔ B は「どんぐりの森」',
        area: { x: 0.808, y: 0.506, width: 0.167, height: 0.073 },
      },
      {
        id: 'sparrow',
        label: '案内看板の上の小鳥：A はとまっている ↔ B はいない',
        area: { x: 0.863, y: 0.423, width: 0.09, height: 0.077 },
      },
      {
        id: 'leash',
        label: '犬のリード：A は赤 ↔ B は緑色',
        area: { x: 0.512, y: 0.641, width: 0.2, height: 0.2 },
      },
      {
        id: 'bottle',
        label: '左奥のベンチの上：A は青い水筒がある ↔ B はない',
        area: { x: 0.106, y: 0.568, width: 0.048, height: 0.091 },
      },
    ],
  },
  // 元：normal/4.jpeg A x22 y181 w642 h558、B は x+658
  {
    id: 'normal-4',
    level: 'normal',
    scene: '下町の駄菓子屋さん',
    imageA: 'img/spot-the-difference/normal/4-a.webp',
    imageB: 'img/spot-the-difference/normal/4-b.webp',
    width: 642,
    height: 558,
    differences: [
      {
        id: 'gacha',
        label: '店頭のガチャガチャの色：A は赤 ↔ B は青',
        area: { x: 0.047, y: 0.48, width: 0.159, height: 0.473 },
      },
      {
        id: 'flag',
        label: '軒先の旗：A は「ラムネ」 ↔ B は「かき氷」',
        area: { x: 0.849, y: 0.308, width: 0.104, height: 0.176 },
      },
      {
        id: 'cat',
        label: '木のベンチの上：A はトラねこが眠っている ↔ B はねこがいない',
        area: { x: 0.626, y: 0.735, width: 0.165, height: 0.104 },
      },
      {
        id: 'basket',
        label: 'ベンチの上のかごの中身：A は赤いりんご ↔ B は黄色いみかん',
        area: { x: 0.804, y: 0.677, width: 0.107, height: 0.115 },
      },
      {
        id: 'toy',
        label: '軒先のおもちゃ（いちばん右）：A は青い袋のおもちゃ ↔ B はカラフルな風車',
        area: { x: 0.6, y: 0.278, width: 0.067, height: 0.156 },
      },
      {
        id: 'candy',
        label: '飛行機の右のあめのおもちゃ：A は赤 ↔ B は黄色',
        area: { x: 0.495, y: 0.296, width: 0.053, height: 0.095 },
      },
    ],
  },
  // 元：normal/5.jpeg A x23 y175 w641 h560、B は x+657
  {
    id: 'normal-5',
    level: 'normal',
    scene: 'ふれあい牧場',
    imageA: 'img/spot-the-difference/normal/5-a.webp',
    imageB: 'img/spot-the-difference/normal/5-b.webp',
    width: 641,
    height: 560,
    differences: [
      {
        id: 'sign',
        label: '左下の木の看板の文字：A は「ふれあい広場」 ↔ B は「ひつじ牧場」',
        area: { x: 0.031, y: 0.75, width: 0.206, height: 0.093 },
      },
      {
        id: 'halter',
        label: 'ポニーの頭：A は赤い頭絡を付けている ↔ B は何も付けていない',
        area: { x: 0.382, y: 0.509, width: 0.098, height: 0.089 },
      },
      {
        id: 'sparrow',
        label: '柵の上の小鳥：A はとまっている ↔ B はいない',
        area: { x: 0.718, y: 0.564, width: 0.09, height: 0.086 },
      },
      {
        id: 'bucket',
        label: '手前右のバケツ：A は青 ↔ B は黄色',
        area: { x: 0.783, y: 0.779, width: 0.134, height: 0.171 },
      },
      {
        id: 'chick',
        label: '手前中央の足元：A は黄色いひよこ ↔ B は小さな白い子ヤギ',
        area: { x: 0.346, y: 0.736, width: 0.203, height: 0.214 },
      },
      {
        id: 'rabbit',
        label: 'うさぎ小屋の左のうさぎ：A は茶色 ↔ B は白',
        area: { x: 0.783, y: 0.504, width: 0.075, height: 0.1 },
      },
    ],
  },
  // 元：normal/6.jpeg A x31 y160 w632 h575、B は x+650
  {
    id: 'normal-6',
    level: 'normal',
    scene: '街の和菓子屋さん',
    imageA: 'img/spot-the-difference/normal/6-a.webp',
    imageB: 'img/spot-the-difference/normal/6-b.webp',
    width: 632,
    height: 575,
    differences: [
      {
        id: 'noren',
        label: 'のれんの色と文字：A は紺色で「だんご」 ↔ B は緑色で「大福」',
        area: { x: 0.403, y: 0.287, width: 0.28, height: 0.11 },
      },
      {
        id: 'lantern',
        label: '吊り下げ提灯の文字：A は「串だんご」 ↔ B は「お茶」',
        area: { x: 0.218, y: 0.27, width: 0.114, height: 0.203 },
      },
      {
        id: 'clock',
        label: '柱の壁掛け時計の時刻：A は 10 時 ↔ B は 1 時',
        area: { x: 0.709, y: 0.337, width: 0.082, height: 0.09 },
      },
      {
        id: 'cat',
        label: '赤い縁台の上：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.358, y: 0.739, width: 0.171, height: 0.103 },
      },
      {
        id: 'bike-basket',
        label: '左はしの自転車の前かご：A は買い物袋が入っている ↔ B は空っぽ',
        area: { x: 0.13, y: 0.612, width: 0.123, height: 0.143 },
      },
    ],
  },
  // 元：hard/1.jpeg A x24 y141 w640 h593、B は x+657
  {
    id: 'hard-1',
    level: 'hard',
    scene: '昔ながらの商店街',
    imageA: 'img/spot-the-difference/hard/1-a.webp',
    imageB: 'img/spot-the-difference/hard/1-b.webp',
    width: 640,
    height: 593,
    differences: [
      {
        id: 'croissant',
        label: 'パン屋の看板の絵：A はクロワッサン ↔ B はメロンパン',
        area: { x: 0.231, y: 0.273, width: 0.084, height: 0.071 },
      },
      {
        id: 'apple',
        label: '青果の看板の絵：A はりんご ↔ B はみかん',
        area: { x: 0.878, y: 0.206, width: 0.081, height: 0.094 },
      },
      {
        id: 'cat',
        label: '青果の日よけの上：A はねこがいる ↔ B はいない',
        area: { x: 0.711, y: 0.331, width: 0.098, height: 0.098 },
      },
      {
        id: 'banner',
        label: 'パン屋の前ののぼり：A は「特売」 ↔ B は「新鮮」',
        area: { x: 0.32, y: 0.455, width: 0.105, height: 0.135 },
      },
      {
        id: 'watermelon',
        label: '手前の木箱の中身：A はスイカ ↔ B は黄色いメロン',
        area: { x: 0.8, y: 0.786, width: 0.175, height: 0.105 },
      },
      {
        id: 'bike-basket',
        label: '自転車の前かご：A は荷物が入っている ↔ B は空っぽ',
        area: { x: 0.091, y: 0.695, width: 0.116, height: 0.111 },
      },
      {
        id: 'clock',
        label: 'パン屋の壁の丸時計：A は 10 時 ↔ B は 12 時',
        area: { x: 0.023, y: 0.425, width: 0.083, height: 0.103 },
      },
    ],
  },
  // 元：hard/2.jpeg A x34 y181 w626 h541、B は x+650
  {
    id: 'hard-2',
    level: 'hard',
    scene: '海の見える朝市',
    imageA: 'img/spot-the-difference/hard/2-a.webp',
    imageB: 'img/spot-the-difference/hard/2-b.webp',
    width: 626,
    height: 541,
    differences: [
      {
        id: 'clock',
        label: '電柱の丸時計：A は 10 時 ↔ B は 12 時',
        area: { x: 0.671, y: 0.196, width: 0.077, height: 0.096 },
      },
      {
        id: 'sign',
        label: '魚屋さんの吊り下げ看板：A は「朝市」 ↔ B は「特売」',
        area: { x: 0.319, y: 0.344, width: 0.086, height: 0.159 },
      },
      {
        id: 'awning',
        label: '八百屋さんの日よけの柄：A は赤と白のしま ↔ B は緑と白のしま',
        area: { x: 0.7, y: 0.277, width: 0.3, height: 0.115 },
      },
      {
        id: 'watermelon',
        label: '手前の木箱の中身：A はスイカ ↔ B はカボチャ',
        area: { x: 0.703, y: 0.786, width: 0.211, height: 0.116 },
      },
      {
        id: 'cat',
        label: '魚屋さんの台の下：A は三毛ねこが座っている ↔ B はねこがいない',
        area: { x: 0.192, y: 0.841, width: 0.157, height: 0.116 },
      },
      {
        id: 'seagull',
        label: '奥の船着き場の柱：A はカモメがとまっている ↔ B はいない',
        area: { x: 0.495, y: 0.477, width: 0.061, height: 0.059 },
      },
      {
        id: 'boat',
        label: '港の漁船の船体のふち：A は赤いライン ↔ B は青いライン',
        area: { x: 0.419, y: 0.414, width: 0.153, height: 0.052 },
      },
    ],
  },
  // 元：hard/3.jpeg A x23 y161 w640 h573、B は x+658
  {
    id: 'hard-3',
    level: 'hard',
    scene: 'レトロな純喫茶',
    imageA: 'img/spot-the-difference/hard/3-a.webp',
    imageB: 'img/spot-the-difference/hard/3-b.webp',
    width: 640,
    height: 573,
    differences: [
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 3 時 ↔ B は 5 時',
        area: { x: 0.081, y: 0.126, width: 0.119, height: 0.14 },
      },
      {
        id: 'menu',
        label: 'メニュー黒板の絵：A はコーヒーカップ ↔ B はパンケーキ',
        area: { x: 0.219, y: 0.305, width: 0.091, height: 0.082 },
      },
      {
        id: 'lamp',
        label: '天井のステンドグラスのランプ：A は緑色 ↔ B は赤色',
        area: { x: 0.32, y: 0.183, width: 0.152, height: 0.11 },
      },
      {
        id: 'drink',
        label: '手前のテーブルの飲み物：A はメロンクリームソーダ ↔ B はアイスコーヒー',
        area: { x: 0.431, y: 0.597, width: 0.066, height: 0.133 },
      },
      {
        id: 'tray',
        label: '店員さんのお盆の上：A はコーヒーポット ↔ B は水差し',
        area: { x: 0.594, y: 0.45, width: 0.075, height: 0.087 },
      },
      {
        id: 'cat',
        label: 'カウンター席の足元：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.728, y: 0.681, width: 0.128, height: 0.101 },
      },
      {
        id: 'magazine',
        label: 'マガジンラックのいちばん下の本：A はねこの絵 ↔ B は電車の絵',
        area: { x: 0.859, y: 0.789, width: 0.097, height: 0.14 },
      },
      {
        id: 'shelf',
        label: '奥の食器棚のいちばん上：A は何もない ↔ B はつぼが並んでいる',
        area: { x: 0.472, y: 0.175, width: 0.141, height: 0.07 },
      },
      {
        id: 'reader',
        label: 'カウンターで新聞を読む男の人の服：A は青 ↔ B は緑色',
        area: { x: 0.773, y: 0.358, width: 0.089, height: 0.157 },
      },
    ],
  },
  // 元：hard/4.jpeg A x24 y153 w640 h580、B は x+657
  {
    id: 'hard-4',
    level: 'hard',
    scene: 'ローカル線の駅のホーム',
    imageA: 'img/spot-the-difference/hard/4-a.webp',
    imageB: 'img/spot-the-difference/hard/4-b.webp',
    width: 640,
    height: 580,
    differences: [
      {
        id: 'clock',
        label: '駅舎の丸時計の時刻：A は 10 時 ↔ B は 12 時',
        area: { x: 0.777, y: 0.217, width: 0.106, height: 0.124 },
      },
      {
        id: 'train-band',
        label: '列車の帯の色：A は赤 ↔ B は緑色',
        area: { x: 0.05, y: 0.555, width: 0.338, height: 0.052 },
      },
      {
        id: 'station-sign',
        label: '柱の駅名看板：A は「あさひ駅」 ↔ B は「ひかり駅」',
        area: { x: 0.503, y: 0.41, width: 0.109, height: 0.048 },
      },
      {
        id: 'sparrow',
        label: '赤い丸型ポストの上：A は小鳥がとまっている ↔ B はいない',
        area: { x: 0.766, y: 0.507, width: 0.069, height: 0.059 },
      },
      {
        id: 'banner',
        label: '売店ののぼり：A は「お弁当」 ↔ B は「お土産」',
        area: { x: 0.897, y: 0.445, width: 0.072, height: 0.155 },
      },
      {
        id: 'cat',
        label: '手前のベンチの足元：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.666, y: 0.879, width: 0.138, height: 0.083 },
      },
      {
        id: 'bike-basket',
        label: '自転車の前かご：A は買い物袋が入ったかごがある ↔ B はかごがない',
        area: { x: 0.891, y: 0.707, width: 0.086, height: 0.083 },
      },
      {
        id: 'cardigan',
        label: 'ベンチのおばあさんの上着：A は黄色 ↔ B はうす紫色',
        area: { x: 0.656, y: 0.716, width: 0.086, height: 0.121 },
      },
    ],
  },
  // 元：hard/5.jpeg A x23 y149 w642 h586、B は x+657
  {
    id: 'hard-5',
    level: 'hard',
    scene: 'レトロな銭湯',
    imageA: 'img/spot-the-difference/hard/5-a.webp',
    imageB: 'img/spot-the-difference/hard/5-b.webp',
    width: 642,
    height: 586,
    differences: [
      {
        id: 'noren',
        label: '中央ののれん：A は赤地に「ゆ」 ↔ B は青地に「湯」',
        area: { x: 0.112, y: 0.273, width: 0.196, height: 0.092 },
      },
      {
        id: 'clock',
        label: '柱の大きな壁掛け時計の時刻：A は 4 時 ↔ B は 6 時',
        area: { x: 0.417, y: 0.212, width: 0.069, height: 0.082 },
      },
      {
        id: 'maneki-neko',
        label: '飲み物の冷蔵庫の上：A は黄色い招きねこ ↔ B は何もない',
        area: { x: 0.467, y: 0.321, width: 0.07, height: 0.078 },
      },
      {
        id: 'towel',
        label: 'おばあさんの肩のタオル：A はピンク色 ↔ B はうす青色',
        area: { x: 0.53, y: 0.543, width: 0.093, height: 0.102 },
      },
      {
        id: 'scale',
        label: '右の体重計の文字盤：A は白 ↔ B は黄色',
        area: { x: 0.802, y: 0.447, width: 0.107, height: 0.089 },
      },
      {
        id: 'garden',
        label: '右奥の中庭の植木：A は赤い花 ↔ B は黄色い花',
        area: { x: 0.642, y: 0.389, width: 0.125, height: 0.143 },
      },
      {
        id: 'cat',
        label: '体重計の横のすのこの上：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.864, y: 0.674, width: 0.123, height: 0.077 },
      },
      {
        id: 'reader',
        label: '新聞を読む人の服：A は緑色 ↔ B はピンク色',
        area: { x: 0.623, y: 0.538, width: 0.097, height: 0.119 },
      },
    ],
  },
  // 元：hard/6.jpeg A x23 y144 w640 h589、B は x+658
  {
    id: 'hard-6',
    level: 'hard',
    scene: '神社の夏祭り',
    imageA: 'img/spot-the-difference/hard/6-a.webp',
    imageB: 'img/spot-the-difference/hard/6-b.webp',
    width: 640,
    height: 589,
    differences: [
      {
        id: 'left-sign',
        label: '左の屋台の縦看板：A は「たこ焼き」 ↔ B は「焼きそば」',
        area: { x: 0.028, y: 0.39, width: 0.087, height: 0.224 },
      },
      {
        id: 'right-sign',
        label: '右の屋台の青い看板：A は「金魚すくい」 ↔ B は「水ヨーヨー」',
        area: { x: 0.722, y: 0.314, width: 0.222, height: 0.093 },
      },
      {
        id: 'cat',
        label: '左手前の石灯籠の上：A は三毛ねこが座っている ↔ B はねこがいない',
        area: { x: 0.041, y: 0.621, width: 0.106, height: 0.132 },
      },
      {
        id: 'uchiwa',
        label: 'おじいさんのうちわの柄：A は青い波模様 ↔ B は赤い花火模様',
        area: { x: 0.297, y: 0.603, width: 0.094, height: 0.093 },
      },
      {
        id: 'hachimaki',
        label: 'たこ焼き屋さんの店員のはちまき：A は青 ↔ B は白',
        area: { x: 0.125, y: 0.438, width: 0.084, height: 0.044 },
      },
      {
        id: 'lantern',
        label: '右の屋台の吊り下げ提灯（はし）：A は赤白のしま ↔ B は緑白のしま',
        area: { x: 0.914, y: 0.387, width: 0.08, height: 0.109 },
      },
      {
        id: 'tub',
        label: '右の屋台の水槽の中身：A は泳ぐ金魚 ↔ B は水ヨーヨー',
        area: { x: 0.762, y: 0.767, width: 0.209, height: 0.163 },
      },
      {
        id: 'boy',
        label: '水槽の前の男の子の服：A はオレンジ色 ↔ B は青',
        area: { x: 0.664, y: 0.676, width: 0.089, height: 0.126 },
      },
      {
        id: 'girl',
        label: '水槽の奥の女の子の服：A は黄色 ↔ B はピンク色',
        area: { x: 0.883, y: 0.747, width: 0.098, height: 0.102 },
      },
      {
        id: 'bag',
        label: '奥を歩く女の人のかばん：A はベージュ ↔ B は白にピンク',
        area: { x: 0.622, y: 0.615, width: 0.059, height: 0.085 },
      },
      {
        id: 'small-lantern',
        label: '右の屋台の左の小さい提灯：A は赤白のしま ↔ B は緑白のしま',
        area: { x: 0.706, y: 0.433, width: 0.052, height: 0.068 },
      },
      {
        id: 'balloons',
        label: '右の屋台の軒下：A は何もない ↔ B は水ヨーヨーの飾りがある',
        area: { x: 0.766, y: 0.452, width: 0.086, height: 0.061 },
      },
    ],
  },
] as const satisfies readonly SpotPuzzle[]
