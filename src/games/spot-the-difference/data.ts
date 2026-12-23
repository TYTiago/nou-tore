import type { SpotPuzzle } from './types'

/**
 * まちがいさがしの絵の組（各レベル 24 組）。絵はユーザーが Gemini の画像生成で作ったもの（docs/licenses.md）。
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
  // 元：easy/7.jpeg A x34 y148 w624 h586、B は x+652
  {
    id: 'easy-7',
    level: 'easy',
    scene: '森のクマの親子と動物たち',
    imageA: 'img/spot-the-difference/easy/7-a.webp',
    imageB: 'img/spot-the-difference/easy/7-b.webp',
    width: 624,
    height: 586,
    differences: [
      {
        id: 'squirrel',
        label: '丸太の上のリス：A はどんぐりを持ったリスがいる ↔ B はリスがいない',
        area: { x: 0.173, y: 0.389, width: 0.231, height: 0.184 },
      },
      {
        id: 'bandana',
        label: '子グマの首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.33, y: 0.654, width: 0.138, height: 0.077 },
      },
      {
        id: 'flower',
        label: '親グマの足元の花：A はピンク色の花が 3 つ ↔ B は黄色い花が 2 つ',
        area: { x: 0.795, y: 0.642, width: 0.176, height: 0.186 },
      },
      {
        id: 'butterfly',
        label: '右のちょうの色：A はオレンジ色 ↔ B はうす紫色',
        area: { x: 0.593, y: 0.176, width: 0.077, height: 0.08 },
      },
    ],
  },
  // 元：easy/8.jpeg A x35 y154 w620 h569、B は x+652
  {
    id: 'easy-8',
    level: 'easy',
    scene: 'のどかな牧場のひつじ・アルパカ・うさぎ',
    imageA: 'img/spot-the-difference/easy/8-a.webp',
    imageB: 'img/spot-the-difference/easy/8-b.webp',
    width: 620,
    height: 569,
    differences: [
      {
        id: 'lamb',
        label: '子ひつじ：A は丸まって眠っている ↔ B は立ってお母さんを見ている',
        area: { x: 0.352, y: 0.606, width: 0.265, height: 0.255 },
      },
      {
        id: 'bandana',
        label: 'アルパカの首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.606, y: 0.45, width: 0.145, height: 0.134 },
      },
      {
        id: 'bird',
        label: '右奥の柵の柱の上：A は青い小鳥がとまっている ↔ B は鳥がいない',
        area: { x: 0.887, y: 0.344, width: 0.094, height: 0.084 },
      },
      {
        id: 'sheep',
        label: 'お母さんひつじ：A は座っている ↔ B は立っている',
        area: { x: 0.077, y: 0.457, width: 0.345, height: 0.401 },
      },
    ],
  },
  // 元：easy/9.jpeg A x38 y153 w618 h571、B は x+650
  {
    id: 'easy-9',
    level: 'easy',
    scene: 'お部屋のかわいいペットたち',
    imageA: 'img/spot-the-difference/easy/9-a.webp',
    imageB: 'img/spot-the-difference/easy/9-b.webp',
    width: 618,
    height: 571,
    differences: [
      {
        id: 'collar',
        label: 'ゴールデンレトリバーの首輪：A は赤 ↔ B は青',
        area: { x: 0.385, y: 0.574, width: 0.142, height: 0.112 },
      },
      {
        id: 'ball',
        label: '子ねこの前：A は黄色い毛糸玉 ↔ B は赤いボール',
        area: { x: 0.608, y: 0.816, width: 0.168, height: 0.105 },
      },
      {
        id: 'flower',
        label: '窓辺の鉢植えの花：A はピンク色の花が 3 つ ↔ B は黄色い花が 2 つ',
        area: { x: 0.644, y: 0.193, width: 0.126, height: 0.154 },
      },
    ],
  },
  // 元：easy/10.jpeg A x23 y161 w640 h572、B は x+658
  {
    id: 'easy-10',
    level: 'easy',
    scene: '春のいちご狩り',
    imageA: 'img/spot-the-difference/easy/10-a.webp',
    imageB: 'img/spot-the-difference/easy/10-b.webp',
    width: 640,
    height: 572,
    differences: [
      {
        id: 'basket',
        label: '手前のベンチの上のかご：A はいちごがたくさん ↔ B は 1 こだけ',
        area: { x: 0.284, y: 0.731, width: 0.138, height: 0.094 },
      },
      {
        id: 'bottle',
        label: '右のベンチの上の水筒：A は青 ↔ B は黄色',
        area: { x: 0.75, y: 0.65, width: 0.075, height: 0.185 },
      },
      {
        id: 'sparrow',
        label: '右はしの木の支柱の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.85, y: 0.587, width: 0.113, height: 0.105 },
      },
    ],
  },
  // 元：easy/11.jpeg A x23 y131 w641 h608、B は x+658
  {
    id: 'easy-11',
    level: 'easy',
    scene: 'おうちでひな祭り',
    imageA: 'img/spot-the-difference/easy/11-a.webp',
    imageB: 'img/spot-the-difference/easy/11-b.webp',
    width: 641,
    height: 608,
    differences: [
      {
        id: 'lantern',
        label: 'ひな壇の左のぼんぼり：A は明かりがついている ↔ B は消えている',
        area: { x: 0.056, y: 0.211, width: 0.081, height: 0.171 },
      },
      {
        id: 'sweets',
        label: '丸テーブルのお菓子：A はひし餅が 2 つ ↔ B はロールケーキとからのお盆',
        area: { x: 0.406, y: 0.671, width: 0.197, height: 0.132 },
      },
      {
        id: 'ribbon',
        label: '右の花びんの首元：A はピンク色のリボン ↔ B はリボンがない',
        area: { x: 0.852, y: 0.615, width: 0.087, height: 0.086 },
      },
      {
        id: 'cup',
        label: '丸テーブルの右はし：A はお茶の湯のみ ↔ B はピンク色の丸いお菓子',
        area: { x: 0.605, y: 0.714, width: 0.066, height: 0.069 },
      },
    ],
  },
  // 元：easy/12.jpeg A x23 y147 w641 h592、B は x+657
  {
    id: 'easy-12',
    level: 'easy',
    scene: '夏の縁側とスイカ',
    imageA: 'img/spot-the-difference/easy/12-a.webp',
    imageB: 'img/spot-the-difference/easy/12-b.webp',
    width: 641,
    height: 592,
    differences: [
      {
        id: 'wind-chime',
        label: '軒下の風鈴：A は青 ↔ B は赤',
        area: { x: 0.337, y: 0.118, width: 0.084, height: 0.26 },
      },
      {
        id: 'sunflower',
        label: '左奥の庭のひまわり：A は 4 本 ↔ B は 1 本',
        area: { x: 0.012, y: 0.372, width: 0.24, height: 0.26 },
      },
      {
        id: 'incense-pig',
        label: '踏み石の横：A はぶたの蚊取り線香入れがある ↔ B はない',
        area: { x: 0.699, y: 0.834, width: 0.122, height: 0.159 },
      },
    ],
  },
  // 元：easy/13.jpeg A x34 y128 w625 h605、B は x+651
  {
    id: 'easy-13',
    level: 'easy',
    scene: '清流で川遊びとスイカ冷やし',
    imageA: 'img/spot-the-difference/easy/13-a.webp',
    imageB: 'img/spot-the-difference/easy/13-b.webp',
    width: 625,
    height: 605,
    differences: [
      {
        id: 'watermelon',
        label: '川の中：A はロープで結んだスイカがある ↔ B はスイカがない',
        area: { x: 0.544, y: 0.77, width: 0.339, height: 0.192 },
      },
      {
        id: 'dragonfly',
        label: '左下の岩の上：A は赤トンボがとまっている ↔ B はいない',
        area: { x: 0.096, y: 0.731, width: 0.163, height: 0.132 },
      },
      {
        id: 'cooler',
        label: '右奥のクーラーボックス：A は赤 ↔ B は緑色',
        area: { x: 0.858, y: 0.532, width: 0.115, height: 0.102 },
      },
      {
        id: 'girl',
        label: '女の子の服：A は黄色とオレンジ色 ↔ B はピンク色',
        area: { x: 0.648, y: 0.575, width: 0.152, height: 0.139 },
      },
      {
        id: 'sheet',
        label: '帽子の下のシートのしま：A はオレンジ色 ↔ B は水色',
        area: { x: 0.714, y: 0.489, width: 0.141, height: 0.089 },
      },
    ],
  },
  // 元：easy/14.jpeg A x32 y137 w627 h586、B は x+653
  {
    id: 'easy-14',
    level: 'easy',
    scene: '秋の庭先で焼き芋',
    imageA: 'img/spot-the-difference/easy/14-a.webp',
    imageB: 'img/spot-the-difference/easy/14-b.webp',
    width: 627,
    height: 586,
    differences: [
      {
        id: 'sparrow',
        label: '左の竹垣の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.041, y: 0.608, width: 0.086, height: 0.078 },
      },
      {
        id: 'basket',
        label: '手前の台の上のかご：A は芋がたくさん ↔ B は 1 本だけ',
        area: { x: 0.746, y: 0.717, width: 0.179, height: 0.13 },
      },
      {
        id: 'teapot',
        label: '縁側の急須：A は赤 ↔ B は青',
        area: { x: 0.845, y: 0.563, width: 0.099, height: 0.109 },
      },
      {
        id: 'ground-bird',
        label: '庭の地面：A は何もいない ↔ B は小鳥がいる',
        area: { x: 0.172, y: 0.56, width: 0.07, height: 0.055 },
      },
      {
        id: 'shoes',
        label: '女の子の靴：A はピンク色 ↔ B は黄土色',
        area: { x: 0.501, y: 0.689, width: 0.089, height: 0.055 },
      },
    ],
  },
  // 元：easy/15.jpeg A x23 y173 w640 h560、B は x+658
  {
    id: 'easy-15',
    level: 'easy',
    scene: '秋の里山で柿もぎと栗拾い',
    imageA: 'img/spot-the-difference/easy/15-a.webp',
    imageB: 'img/spot-the-difference/easy/15-b.webp',
    width: 640,
    height: 560,
    differences: [
      {
        id: 'sparrow',
        label: '左はしの木の柵の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.053, y: 0.45, width: 0.091, height: 0.089 },
      },
      {
        id: 'bottle',
        label: '右のベンチの上の水筒：A は赤 ↔ B は青',
        area: { x: 0.75, y: 0.571, width: 0.066, height: 0.157 },
      },
      {
        id: 'basket',
        label: '右のベンチの上のかご：A は柿がたくさん ↔ B は 1 こだけ',
        area: { x: 0.819, y: 0.607, width: 0.141, height: 0.082 },
      },
    ],
  },
  // 元：easy/16.jpeg A x34 y176 w623 h546、B は x+652
  {
    id: 'easy-16',
    level: 'easy',
    scene: '雪の庭で雪だるま作り',
    imageA: 'img/spot-the-difference/easy/16-a.webp',
    imageB: 'img/spot-the-difference/easy/16-b.webp',
    width: 623,
    height: 546,
    differences: [
      {
        id: 'bucket',
        label: '雪だるまの頭のバケツ：A は赤 ↔ B は黄色',
        area: { x: 0.456, y: 0.339, width: 0.144, height: 0.178 },
      },
      {
        id: 'sparrow',
        label: '左はしの木の柵の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.083, y: 0.612, width: 0.106, height: 0.095 },
      },
      {
        id: 'bottle',
        label: '右のベンチの上の水筒：A は青 ↔ B は赤',
        area: { x: 0.867, y: 0.634, width: 0.08, height: 0.172 },
      },
      {
        id: 'twig',
        label: '左下の雪の中：A は小さい木の枝がある ↔ B はない',
        area: { x: 0.189, y: 0.89, width: 0.071, height: 0.103 },
      },
    ],
  },
  // 元：easy/17.jpeg A x22 y161 w643 h577、B は x+657
  {
    id: 'easy-17',
    level: 'easy',
    scene: '雪の縁側と椿の花',
    imageA: 'img/spot-the-difference/easy/17-a.webp',
    imageB: 'img/spot-the-difference/easy/17-b.webp',
    width: 643,
    height: 577,
    differences: [
      {
        id: 'feeder',
        label: '左の木の餌台：A はみかんと小鳥 ↔ B はからっぽ',
        area: { x: 0.233, y: 0.381, width: 0.143, height: 0.114 },
      },
      {
        id: 'teapot',
        label: '縁側の急須：A は赤 ↔ B は青',
        area: { x: 0.837, y: 0.558, width: 0.081, height: 0.09 },
      },
      {
        id: 'camellia',
        label: '左手前の椿の花：A は 5 つ ↔ B は 3 つ',
        area: { x: 0.022, y: 0.641, width: 0.345, height: 0.333 },
      },
    ],
  },
  // 元：easy/18.jpeg A x37 y193 w621 h528、B は x+650
  {
    id: 'easy-18',
    level: 'easy',
    scene: 'おうちでおやつの時間',
    imageA: 'img/spot-the-difference/easy/18-a.webp',
    imageB: 'img/spot-the-difference/easy/18-b.webp',
    width: 621,
    height: 528,
    differences: [
      {
        id: 'cherry',
        label: 'プリンの上：A は赤いサクランボがある ↔ B はサクランボがない',
        area: { x: 0.615, y: 0.568, width: 0.068, height: 0.095 },
      },
      {
        id: 'teapot',
        label: '右のポット：A は緑色 ↔ B は赤オレンジ色',
        area: { x: 0.705, y: 0.739, width: 0.238, height: 0.205 },
      },
      {
        id: 'cookie',
        label: '手前のお皿のクッキー：A は 4 まい ↔ B は 1 まい',
        area: { x: 0.457, y: 0.803, width: 0.235, height: 0.144 },
      },
    ],
  },
  // 元：easy/19.jpeg A x23 y171 w642 h561、B は x+656
  {
    id: 'easy-19',
    level: 'easy',
    scene: '桜の下でお弁当',
    imageA: 'img/spot-the-difference/easy/19-a.webp',
    imageB: 'img/spot-the-difference/easy/19-b.webp',
    width: 642,
    height: 561,
    differences: [
      {
        id: 'dog',
        label: '右下の柴犬：A は丸まって眠っている ↔ B は起きてお座りしている',
        area: { x: 0.701, y: 0.635, width: 0.259, height: 0.296 },
      },
      {
        id: 'bottle',
        label: '左下の水筒：A は赤 ↔ B は緑色',
        area: { x: 0.237, y: 0.706, width: 0.081, height: 0.221 },
      },
      {
        id: 'strawberry',
        label: 'お重の横のイチゴ：A はたくさん ↔ B は 1 こだけ',
        area: { x: 0.548, y: 0.763, width: 0.143, height: 0.125 },
      },
    ],
  },
  // 元：easy/20.jpeg A x33 y192 w626 h532、B は x+650
  {
    id: 'easy-20',
    level: 'easy',
    scene: 'おうちで和の朝ごはん',
    imageA: 'img/spot-the-difference/easy/20-a.webp',
    imageB: 'img/spot-the-difference/easy/20-b.webp',
    width: 626,
    height: 532,
    differences: [
      {
        id: 'umeboshi',
        label: '手前の小皿：A は梅干しがある ↔ B は梅干しがない',
        area: { x: 0.415, y: 0.857, width: 0.134, height: 0.102 },
      },
      {
        id: 'tamagoyaki',
        label: 'お皿の卵焼き：A は 3 切れ ↔ B は 1 切れ',
        area: { x: 0.534, y: 0.767, width: 0.217, height: 0.139 },
      },
      {
        id: 'teapot',
        label: '右の急須：A は緑色 ↔ B は茶色',
        area: { x: 0.744, y: 0.669, width: 0.182, height: 0.173 },
      },
    ],
  },
  // 元：easy/21.jpeg A x35 y178 w624 h544、B は x+650
  {
    id: 'easy-21',
    level: 'easy',
    scene: '桜の駅と蒸気機関車',
    imageA: 'img/spot-the-difference/easy/21-a.webp',
    imageB: 'img/spot-the-difference/easy/21-b.webp',
    width: 624,
    height: 544,
    differences: [
      {
        id: 'bag',
        label: '左下のベンチの上のかばん：A は青 ↔ B は赤',
        area: { x: 0.051, y: 0.71, width: 0.109, height: 0.129 },
      },
      {
        id: 'clock',
        label: 'ホームの時計の時刻：A は 12 時 10 分前 ↔ B は 12 時',
        area: { x: 0.292, y: 0.268, width: 0.106, height: 0.136 },
      },
      {
        id: 'plate',
        label: '機関車の正面のプレート：A は赤 ↔ B は黄色',
        area: { x: 0.692, y: 0.441, width: 0.096, height: 0.132 },
      },
    ],
  },
  // 元：easy/22.jpeg A x38 y185 w620 h538、B は x+649
  {
    id: 'easy-22',
    level: 'easy',
    scene: '街を走る路面電車',
    imageA: 'img/spot-the-difference/easy/22-a.webp',
    imageB: 'img/spot-the-difference/easy/22-b.webp',
    width: 620,
    height: 538,
    differences: [
      {
        id: 'sign',
        label: '右の停留所の名前：A は「桜町」 ↔ B は「中央町」',
        area: { x: 0.816, y: 0.32, width: 0.084, height: 0.32 },
      },
      {
        id: 'bag',
        label: '右のベンチの上のかばん：A は青 ↔ B は赤',
        area: { x: 0.848, y: 0.68, width: 0.106, height: 0.138 },
      },
      {
        id: 'light',
        label: '電車の正面の下のライト：A は赤いふちで白い ↔ B は黄色く光っている',
        area: { x: 0.368, y: 0.558, width: 0.068, height: 0.078 },
      },
    ],
  },
  // 元：easy/23.jpeg A x24 y163 w640 h570、B は x+655
  {
    id: 'easy-23',
    level: 'easy',
    scene: '公園でゲートボール',
    imageA: 'img/spot-the-difference/easy/23-a.webp',
    imageB: 'img/spot-the-difference/easy/23-b.webp',
    width: 640,
    height: 570,
    differences: [
      {
        id: 'sparrow',
        label: '左下の木の柵の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.059, y: 0.733, width: 0.116, height: 0.102 },
      },
      {
        id: 'bottle',
        label: 'ベンチの上の水筒：A は青 ↔ B は赤',
        area: { x: 0.138, y: 0.544, width: 0.059, height: 0.126 },
      },
      {
        id: 'stick',
        label: 'おじいさんのスティックの先：A は赤 ↔ B は青',
        area: { x: 0.481, y: 0.775, width: 0.119, height: 0.095 },
      },
      {
        id: 'roof',
        label: '奥の家の屋根：A は青 ↔ B は灰色',
        area: { x: 0.3, y: 0.119, width: 0.206, height: 0.081 },
      },
      {
        id: 'sleeve',
        label: 'うしろの左の女の人の服：A は黄色 ↔ B はうす紫色',
        area: { x: 0.312, y: 0.344, width: 0.134, height: 0.165 },
      },
    ],
  },
  // 元：easy/24.jpeg A x34 y178 w623 h544、B は x+652
  {
    id: 'easy-24',
    level: 'easy',
    scene: '室内プールで水あそび',
    imageA: 'img/spot-the-difference/easy/24-a.webp',
    imageB: 'img/spot-the-difference/easy/24-b.webp',
    width: 623,
    height: 544,
    differences: [
      {
        id: 'float',
        label: '女の子の腕の浮き輪とゴーグル：A は黄色 ↔ B は赤',
        area: { x: 0.421, y: 0.603, width: 0.25, height: 0.232 },
      },
      {
        id: 'board',
        label: '右のベンチの上のビート板：A は青 ↔ B はオレンジ色',
        area: { x: 0.835, y: 0.511, width: 0.141, height: 0.096 },
      },
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 10 時 ↔ B は 12 時',
        area: { x: 0.632, y: 0.066, width: 0.093, height: 0.125 },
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
  // 元：normal/7.jpeg A x34 y153 w621 h571、B は x+653
  {
    id: 'normal-7',
    level: 'normal',
    scene: '楽しいどうぶつえん',
    imageA: 'img/spot-the-difference/normal/7-a.webp',
    imageB: 'img/spot-the-difference/normal/7-b.webp',
    width: 621,
    height: 571,
    differences: [
      {
        id: 'sign',
        label: '左下の木の看板の文字：A は「どうぶつえん」 ↔ B は「サファリ」',
        area: { x: 0.04, y: 0.694, width: 0.246, height: 0.119 },
      },
      {
        id: 'bow-tie',
        label: 'キリンの首元：A は何もつけていない ↔ B は赤い蝶ネクタイをつけている',
        area: { x: 0.535, y: 0.455, width: 0.084, height: 0.06 },
      },
      {
        id: 'bird',
        label: '中央上の木の枝の上：A は青い小鳥がとまっている ↔ B は鳥がいない',
        area: { x: 0.728, y: 0.256, width: 0.077, height: 0.07 },
      },
      {
        id: 'penguin',
        label: '水たまりのペンギンの数：A は 2 わ ↔ B は 1 わ',
        area: { x: 0.432, y: 0.732, width: 0.206, height: 0.154 },
      },
      {
        id: 'bucket',
        label: '左下の柵の横のバケツの色：A は青 ↔ B は黄色',
        area: { x: 0.214, y: 0.846, width: 0.101, height: 0.114 },
      },
      {
        id: 'branch',
        label: 'コアラの左の葉の枝：A はない ↔ B はある',
        area: { x: 0.75, y: 0.35, width: 0.068, height: 0.074 },
      },
    ],
  },
  // 元：normal/8.jpeg A x23 y140 w639 h595、B は x+659
  {
    id: 'normal-8',
    level: 'normal',
    scene: '公園の池と水鳥たち',
    imageA: 'img/spot-the-difference/normal/8-a.webp',
    imageB: 'img/spot-the-difference/normal/8-b.webp',
    width: 639,
    height: 595,
    differences: [
      {
        id: 'kingfisher',
        label: '左の枝の上：A はカワセミがとまっている ↔ B はいない',
        area: { x: 0.113, y: 0.41, width: 0.141, height: 0.151 },
      },
      {
        id: 'ducklings',
        label: 'カルガモのヒナの数：A は 5 わ ↔ B は 2 わ',
        area: { x: 0.316, y: 0.696, width: 0.288, height: 0.158 },
      },
      {
        id: 'sparrow',
        label: '奥の木の橋の手すりの上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.557, y: 0.292, width: 0.072, height: 0.061 },
      },
      {
        id: 'umbrella',
        label: '右奥のベンチの横：A は黄色い傘がある ↔ B は傘がない',
        area: { x: 0.795, y: 0.35, width: 0.075, height: 0.158 },
      },
      {
        id: 'water-lily',
        label: '手前のスイレンの花：A はピンク色 ↔ B は黄色',
        area: { x: 0.56, y: 0.773, width: 0.397, height: 0.202 },
      },
    ],
  },
  // 元：normal/9.jpeg A x24 y123 w638 h612、B は x+658
  {
    id: 'normal-9',
    level: 'normal',
    scene: '海の生き物たち',
    imageA: 'img/spot-the-difference/normal/9-a.webp',
    imageB: 'img/spot-the-difference/normal/9-b.webp',
    width: 638,
    height: 612,
    differences: [
      {
        id: 'baby-turtle',
        label: '親ウミガメの上：A は小さな子ウミガメがいる ↔ B はいない',
        area: { x: 0.1, y: 0.503, width: 0.132, height: 0.095 },
      },
      {
        id: 'shellfish',
        label: 'ラッコが抱えているもの：A は二枚貝 ↔ B はピンク色のウニ',
        area: { x: 0.721, y: 0.559, width: 0.094, height: 0.082 },
      },
      {
        id: 'fish',
        label: '中央のしま模様の小魚：A は 6 ぴき ↔ B は 3 びき',
        area: { x: 0.483, y: 0.408, width: 0.232, height: 0.183 },
      },
      {
        id: 'starfish',
        label: '左下の岩の上の大きいヒトデ：A はオレンジ色 ↔ B は紫色',
        area: { x: 0.122, y: 0.824, width: 0.132, height: 0.121 },
      },
      {
        id: 'crab',
        label: '手前の砂の上：A は赤いカニがいる ↔ B は石がある',
        area: { x: 0.549, y: 0.856, width: 0.157, height: 0.121 },
      },
    ],
  },
  // 元：normal/10.jpeg A x22 y128 w642 h611、B は x+658
  {
    id: 'normal-10',
    level: 'normal',
    scene: '満開の桜の下でお花見',
    imageA: 'img/spot-the-difference/normal/10-a.webp',
    imageB: 'img/spot-the-difference/normal/10-b.webp',
    width: 642,
    height: 611,
    differences: [
      {
        id: 'bird',
        label: '左上の桜の枝：A はメジロがとまっている ↔ B はいない',
        area: { x: 0.308, y: 0.173, width: 0.14, height: 0.088 },
      },
      {
        id: 'cardigan',
        label: 'おばあさんのカーディガン：A はピンク色 ↔ B はうす紫色',
        area: { x: 0.526, y: 0.612, width: 0.181, height: 0.223 },
      },
      {
        id: 'dango',
        label: '手前のお皿の三色だんご：A は 3 本 ↔ B は 1 本',
        area: { x: 0.523, y: 0.838, width: 0.174, height: 0.101 },
      },
      {
        id: 'swan-boat',
        label: '奥の池：A は白いスワンボートがある ↔ B はない',
        area: { x: 0.757, y: 0.39, width: 0.1, height: 0.092 },
      },
      {
        id: 'umbrella',
        label: '右奥のベンチの横：A は黄色い傘がある ↔ B は傘がない',
        area: { x: 0.891, y: 0.488, width: 0.072, height: 0.137 },
      },
    ],
  },
  // 元：normal/11.jpeg A x35 y163 w621 h558、B は x+651
  {
    id: 'normal-11',
    level: 'normal',
    scene: '春の庭先とツバメの巣',
    imageA: 'img/spot-the-difference/normal/11-a.webp',
    imageB: 'img/spot-the-difference/normal/11-b.webp',
    width: 621,
    height: 558,
    differences: [
      {
        id: 'nest',
        label: '右奥の軒下のツバメの巣：A はヒナが顔を出している ↔ B はヒナがいない',
        area: { x: 0.837, y: 0.111, width: 0.106, height: 0.086 },
      },
      {
        id: 'watering-can',
        label: 'おじいさんのじょうろ：A は緑色 ↔ B は赤',
        area: { x: 0.329, y: 0.545, width: 0.158, height: 0.136 },
      },
      {
        id: 'sparrow',
        label: '左はしの木の柵の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.042, y: 0.491, width: 0.09, height: 0.075 },
      },
      {
        id: 'tulip',
        label: '左下のチューリップ：A は赤 ↔ B は黄色',
        area: { x: 0.01, y: 0.749, width: 0.296, height: 0.219 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は緑色のバンダナ ↔ B はバンダナがない',
        area: { x: 0.76, y: 0.713, width: 0.097, height: 0.093 },
      },
    ],
  },
  // 元：normal/12.jpeg A x34 y154 w622 h570、B は x+652
  {
    id: 'normal-12',
    level: 'normal',
    scene: '神社の夏祭りと盆踊り',
    imageA: 'img/spot-the-difference/normal/12-a.webp',
    imageB: 'img/spot-the-difference/normal/12-b.webp',
    width: 622,
    height: 570,
    differences: [
      {
        id: 'cat',
        label: '左下の石灯籠の足元：A は三毛ねこが座っている ↔ B はねこがいない',
        area: { x: 0.032, y: 0.782, width: 0.141, height: 0.196 },
      },
      {
        id: 'uchiwa',
        label: 'おばあさんのうちわ：A は赤い花柄 ↔ B は青い花柄',
        area: { x: 0.505, y: 0.674, width: 0.122, height: 0.196 },
      },
      {
        id: 'shaved-ice',
        label: '女の子のかき氷：A は赤 ↔ B は緑色',
        area: { x: 0.617, y: 0.786, width: 0.106, height: 0.091 },
      },
      {
        id: 'lantern',
        label: 'かき氷屋さんの提灯の文字：A は「氷」 ↔ B は「祭」',
        area: { x: 0.73, y: 0.421, width: 0.08, height: 0.137 },
      },
      {
        id: 'mask',
        label: 'お面屋さんの上の段の右：A は白いきつね ↔ B は赤い天狗',
        area: { x: 0.907, y: 0.389, width: 0.077, height: 0.119 },
      },
      {
        id: 'yukata',
        label: '左奥の人の浴衣：A は黄色 ↔ B はピンク色',
        area: { x: 0.174, y: 0.502, width: 0.071, height: 0.214 },
      },
    ],
  },
  // 元：normal/13.jpeg A x23 y163 w640 h570、B は x+659
  {
    id: 'normal-13',
    level: 'normal',
    scene: '満開のひまわり畑',
    imageA: 'img/spot-the-difference/normal/13-a.webp',
    imageB: 'img/spot-the-difference/normal/13-b.webp',
    width: 640,
    height: 570,
    differences: [
      {
        id: 'swallow',
        label: '中央の空：A はツバメが飛んでいる ↔ B はいない',
        area: { x: 0.591, y: 0.07, width: 0.078, height: 0.095 },
      },
      {
        id: 'sign',
        label: '右の案内看板の文字：A は「ひまわり園」 ↔ B は「夏の高原」',
        area: { x: 0.766, y: 0.558, width: 0.197, height: 0.119 },
      },
      {
        id: 'ice-cream',
        label: '女の子のソフトクリーム：A は白 ↔ B はピンク色',
        area: { x: 0.506, y: 0.625, width: 0.044, height: 0.102 },
      },
      {
        id: 'bicycle',
        label: '左の柵の自転車：A は赤 ↔ B は青',
        area: { x: 0.106, y: 0.523, width: 0.237, height: 0.221 },
      },
      {
        id: 'butterfly',
        label: '左手前のひまわりの上：A は黄色いチョウがとまっている ↔ B はいない',
        area: { x: 0.188, y: 0.747, width: 0.094, height: 0.126 },
      },
    ],
  },
  // 元：normal/14.jpeg A x23 y140 w640 h593、B は x+657
  {
    id: 'normal-14',
    level: 'normal',
    scene: '紅葉狩りと峠の茶屋',
    imageA: 'img/spot-the-difference/normal/14-a.webp',
    imageB: 'img/spot-the-difference/normal/14-b.webp',
    width: 640,
    height: 593,
    differences: [
      {
        id: 'sign',
        label: '茶屋の看板の文字：A は「もみじ茶屋」 ↔ B は「峠の茶屋」',
        area: { x: 0.416, y: 0.243, width: 0.2, height: 0.088 },
      },
      {
        id: 'cat',
        label: '左の赤い縁台の上：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.084, y: 0.718, width: 0.125, height: 0.081 },
      },
      {
        id: 'shawl',
        label: 'おばあさんのショール：A は赤 ↔ B は紫色',
        area: { x: 0.516, y: 0.587, width: 0.116, height: 0.175 },
      },
      {
        id: 'dango',
        label: '手前のお皿の団子：A は 3 本 ↔ B は 1 本',
        area: { x: 0.397, y: 0.766, width: 0.106, height: 0.054 },
      },
      {
        id: 'heron',
        label: '手前の川の岩の上：A は白いサギが立っている ↔ B はいない',
        area: { x: 0.725, y: 0.725, width: 0.106, height: 0.169 },
      },
      {
        id: 'maple',
        label: '右上の木の葉：A は黄色 ↔ B は赤',
        area: { x: 0.662, y: 0.007, width: 0.331, height: 0.233 },
      },
    ],
  },
  // 元：normal/15.jpeg A x22 y129 w642 h611、B は x+658
  {
    id: 'normal-15',
    level: 'normal',
    scene: 'イチョウの神社で七五三',
    imageA: 'img/spot-the-difference/normal/15-a.webp',
    imageB: 'img/spot-the-difference/normal/15-b.webp',
    width: 642,
    height: 611,
    differences: [
      {
        id: 'sparrow',
        label: '左の石灯籠の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.059, y: 0.347, width: 0.09, height: 0.118 },
      },
      {
        id: 'banner',
        label: '中央ののぼり旗の文字：A は「秋まつり」 ↔ B は「七五三」',
        area: { x: 0.417, y: 0.304, width: 0.093, height: 0.255 },
      },
      {
        id: 'candy-bag',
        label: '女の子の千歳飴の袋：A は赤と緑の模様 ↔ B は青い模様',
        area: { x: 0.508, y: 0.7, width: 0.069, height: 0.173 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.639, y: 0.815, width: 0.1, height: 0.079 },
      },
      {
        id: 'basket',
        label: '右奥の屋台の左のかご：A は山盛り ↔ B は 1 こだけ',
        area: { x: 0.826, y: 0.54, width: 0.093, height: 0.079 },
      },
    ],
  },
  // 元：normal/16.jpeg A x23 y162 w640 h572、B は x+658
  {
    id: 'normal-16',
    level: 'normal',
    scene: 'こたつでみかんとお茶',
    imageA: 'img/spot-the-difference/normal/16-a.webp',
    imageB: 'img/spot-the-difference/normal/16-b.webp',
    width: 640,
    height: 572,
    differences: [
      {
        id: 'cat',
        label: '右下の座布団の上：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.659, y: 0.766, width: 0.2, height: 0.133 },
      },
      {
        id: 'hanten',
        label: 'おばあさんのはんてん：A は赤 ↔ B は紫色',
        area: { x: 0.625, y: 0.446, width: 0.206, height: 0.262 },
      },
      {
        id: 'mikan',
        label: 'こたつの上のかごのみかん：A はたくさん ↔ B は少ない',
        area: { x: 0.391, y: 0.57, width: 0.138, height: 0.084 },
      },
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 10 時 ↔ B は 12 時',
        area: { x: 0.281, y: 0.14, width: 0.097, height: 0.115 },
      },
      {
        id: 'snowman',
        label: '右奥の庭：A は小さな雪だるまがある ↔ B はない',
        area: { x: 0.875, y: 0.413, width: 0.113, height: 0.126 },
      },
    ],
  },
  // 元：normal/17.jpeg A x23 y162 w642 h571、B は x+657
  {
    id: 'normal-17',
    level: 'normal',
    scene: '雪の温泉街と足湯',
    imageA: 'img/spot-the-difference/normal/17-a.webp',
    imageB: 'img/spot-the-difference/normal/17-b.webp',
    width: 642,
    height: 571,
    differences: [
      {
        id: 'lantern',
        label: '足湯の屋根の提灯：A は大きな提灯がある ↔ B はない',
        area: { x: 0.748, y: 0.07, width: 0.093, height: 0.196 },
      },
      {
        id: 'cat',
        label: '左下の石灯籠の足元：A は三毛ねこが座っている ↔ B はねこがいない',
        area: { x: 0.162, y: 0.778, width: 0.112, height: 0.165 },
      },
      {
        id: 'towel',
        label: '右のかごの中：A は白いタオルがある ↔ B はからっぽ',
        area: { x: 0.822, y: 0.669, width: 0.125, height: 0.081 },
      },
      {
        id: 'grandpa',
        label: 'おじいさんの帽子とマフラー：A は茶色 ↔ B は紺色',
        area: { x: 0.461, y: 0.427, width: 0.146, height: 0.27 },
      },
      {
        id: 'sign',
        label: '左奥のお店の看板の文字：A は「温泉まんじゅう」 ↔ B は「温泉たまご」',
        area: { x: 0.293, y: 0.347, width: 0.109, height: 0.2 },
      },
    ],
  },
  // 元：normal/18.jpeg A x33 y163 w626 h561、B は x+651
  {
    id: 'normal-18',
    level: 'normal',
    scene: '街のケーキ屋さん',
    imageA: 'img/spot-the-difference/normal/18-a.webp',
    imageB: 'img/spot-the-difference/normal/18-b.webp',
    width: 626,
    height: 561,
    differences: [
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 10 時 ↔ B は 3 時',
        area: { x: 0.62, y: 0.089, width: 0.125, height: 0.15 },
      },
      {
        id: 'board',
        label: 'カウンターの黒板の文字：A は「本日のケーキ」 ↔ B は「おすすめタルト」',
        area: { x: 0.163, y: 0.36, width: 0.125, height: 0.168 },
      },
      {
        id: 'flower',
        label: 'カウンターの植木鉢の花：A は赤 ↔ B は黄色',
        area: { x: 0.454, y: 0.324, width: 0.102, height: 0.103 },
      },
      {
        id: 'dome',
        label: 'ガラスの丸いケースの中：A はクロワッサンがある ↔ B はからっぽ',
        area: { x: 0.553, y: 0.31, width: 0.16, height: 0.135 },
      },
      {
        id: 'tart',
        label: 'いちばん上の段の丸いタルト：A は赤いイチゴ ↔ B は紫色のブルーベリー',
        area: { x: 0.422, y: 0.549, width: 0.163, height: 0.1 },
      },
    ],
  },
  // 元：normal/19.jpeg A x23 y153 w640 h580、B は x+658
  {
    id: 'normal-19',
    level: 'normal',
    scene: 'カウンターのお寿司屋さん',
    imageA: 'img/spot-the-difference/normal/19-a.webp',
    imageB: 'img/spot-the-difference/normal/19-b.webp',
    width: 640,
    height: 580,
    differences: [
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 12 時 ↔ B は 6 時',
        area: { x: 0.066, y: 0.086, width: 0.15, height: 0.176 },
      },
      {
        id: 'hachimaki',
        label: '大将のはちまき：A は紺色 ↔ B は赤と白のしま',
        area: { x: 0.263, y: 0.169, width: 0.166, height: 0.09 },
      },
      {
        id: 'noren',
        label: '右奥ののれんの文字：A は「すし」 ↔ B は「旬」',
        area: { x: 0.787, y: 0.148, width: 0.206, height: 0.186 },
      },
      {
        id: 'teacup',
        label: '左手前の湯のみ：A は緑色に「寿」の文字 ↔ B は青い波の模様',
        area: { x: 0.056, y: 0.703, width: 0.1, height: 0.148 },
      },
      {
        id: 'sushi',
        label: '手前の台の左はしのお寿司：A は黄色い玉子 ↔ B は赤いマグロ',
        area: { x: 0.272, y: 0.672, width: 0.091, height: 0.069 },
      },
      {
        id: 'grandpa',
        label: 'おじいさんの服：A は茶色 ↔ B は青',
        area: { x: 0.447, y: 0.538, width: 0.325, height: 0.359 },
      },
    ],
  },
  // 元：normal/20.jpeg A x23 y165 w641 h567、B は x+658
  {
    id: 'normal-20',
    level: 'normal',
    scene: 'レトロな洋食屋さん',
    imageA: 'img/spot-the-difference/normal/20-a.webp',
    imageB: 'img/spot-the-difference/normal/20-b.webp',
    width: 641,
    height: 567,
    differences: [
      {
        id: 'board',
        label: '奥の黒板の文字：A は「ハンバーグ」 ↔ B は「エビフライ」',
        area: { x: 0.324, y: 0.148, width: 0.168, height: 0.131 },
      },
      {
        id: 'scarf',
        label: 'コックさんのスカーフ：A は赤 ↔ B は黄色',
        area: { x: 0.537, y: 0.257, width: 0.078, height: 0.102 },
      },
      {
        id: 'tablecloth',
        label: 'テーブルクロス：A は赤と白のチェック ↔ B は緑と白のチェック',
        area: { x: 0.009, y: 0.663, width: 0.983, height: 0.332 },
      },
      {
        id: 'soup',
        label: '手前のスープ：A は黄色 ↔ B は赤',
        area: { x: 0.446, y: 0.832, width: 0.168, height: 0.12 },
      },
      {
        id: 'flower',
        label: '花びんの花：A はピンク色 ↔ B は黄色',
        area: { x: 0.743, y: 0.663, width: 0.128, height: 0.141 },
      },
    ],
  },
  // 元：normal/21.jpeg A x32 y165 w631 h568、B は x+650
  {
    id: 'normal-21',
    level: 'normal',
    scene: '駅前のボンネットバス',
    imageA: 'img/spot-the-difference/normal/21-a.webp',
    imageB: 'img/spot-the-difference/normal/21-b.webp',
    width: 631,
    height: 568,
    differences: [
      {
        id: 'post',
        label: '左の丸いポスト：A は赤 ↔ B は青',
        area: { x: 0.095, y: 0.437, width: 0.067, height: 0.19 },
      },
      {
        id: 'destination',
        label: 'バスの行き先の文字：A は「山ノ手行」 ↔ B は「駅前行」',
        area: { x: 0.333, y: 0.391, width: 0.139, height: 0.049 },
      },
      {
        id: 'bus-stop',
        label: 'バス停の丸い看板：A は赤で、スズメがとまっている ↔ B は黄色で、スズメがいない',
        area: { x: 0.526, y: 0.412, width: 0.089, height: 0.158 },
      },
      {
        id: 'conductor',
        label: 'バスの入り口：A は車掌さんが立っている ↔ B はいない',
        area: { x: 0.616, y: 0.493, width: 0.043, height: 0.282 },
      },
      {
        id: 'basket',
        label: 'おばあさんの手提げかご：A は茶色 ↔ B は緑色',
        area: { x: 0.881, y: 0.746, width: 0.076, height: 0.109 },
      },
    ],
  },
  // 元：normal/22.jpeg A x24 y137 w640 h596、B は x+658
  {
    id: 'normal-22',
    level: 'normal',
    scene: '機関庫と転車台',
    imageA: 'img/spot-the-difference/normal/22-a.webp',
    imageB: 'img/spot-the-difference/normal/22-b.webp',
    width: 640,
    height: 596,
    differences: [
      {
        id: 'sparrow',
        label: '右の街灯の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.878, y: 0.134, width: 0.094, height: 0.077 },
      },
      {
        id: 'clock',
        label: '中央の時計の時刻：A は 10 時 ↔ B は 12 時',
        area: { x: 0.25, y: 0.238, width: 0.072, height: 0.077 },
      },
      {
        id: 'toolbox',
        label: '左下の台車の上の工具箱：A は赤 ↔ B は青',
        area: { x: 0.175, y: 0.755, width: 0.159, height: 0.128 },
      },
      {
        id: 'signal',
        label: '線路のそばの丸い標識：A は赤 ↔ B は黄色',
        area: { x: 0.372, y: 0.671, width: 0.05, height: 0.101 },
      },
      {
        id: 'cap',
        label: 'おじいさんの帽子：A は茶色 ↔ B は紺色の駅員さんの帽子',
        area: { x: 0.65, y: 0.611, width: 0.119, height: 0.081 },
      },
    ],
  },
  // 元：normal/23.jpeg A x23 y146 w637 h587、B は x+661
  {
    id: 'normal-23',
    level: 'normal',
    scene: '少年野球の試合',
    imageA: 'img/spot-the-difference/normal/23-a.webp',
    imageB: 'img/spot-the-difference/normal/23-b.webp',
    width: 637,
    height: 587,
    differences: [
      {
        id: 'board',
        label: '金網の看板の文字：A は「練習試合」 ↔ B は「紅白戦」',
        area: { x: 0.512, y: 0.32, width: 0.141, height: 0.116 },
      },
      {
        id: 'helmet',
        label: 'バッターのヘルメット：A は赤 ↔ B は青',
        area: { x: 0.521, y: 0.484, width: 0.141, height: 0.129 },
      },
      {
        id: 'bucket',
        label: 'ボールの入ったバケツ：A は黄色 ↔ B は赤',
        area: { x: 0.185, y: 0.606, width: 0.091, height: 0.112 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.082, y: 0.624, width: 0.091, height: 0.075 },
      },
      {
        id: 'bag',
        label: 'おばあさんのかばん：A は緑色 ↔ B は茶色',
        area: { x: 0.879, y: 0.436, width: 0.091, height: 0.116 },
      },
    ],
  },
  // 元：normal/24.jpeg A x34 y193 w622 h529、B は x+652
  {
    id: 'normal-24',
    level: 'normal',
    scene: '体育館で卓球大会',
    imageA: 'img/spot-the-difference/normal/24-a.webp',
    imageB: 'img/spot-the-difference/normal/24-b.webp',
    width: 622,
    height: 529,
    differences: [
      {
        id: 'banner',
        label: '横断幕の文字：A は「卓球大会」 ↔ B は「親睦卓球」',
        area: { x: 0.572, y: 0.095, width: 0.354, height: 0.166 },
      },
      {
        id: 'racket',
        label: '手前のおじいさんのラケット：A は赤 ↔ B は青',
        area: { x: 0.28, y: 0.522, width: 0.109, height: 0.113 },
      },
      {
        id: 'score',
        label: '得点板：A は 10 対 8 ↔ B は 11 対 9',
        area: { x: 0.379, y: 0.442, width: 0.109, height: 0.083 },
      },
      {
        id: 'bottle',
        label: '男の子の水筒：A は青 ↔ B はオレンジ色',
        area: { x: 0.736, y: 0.715, width: 0.061, height: 0.117 },
      },
      {
        id: 'balls',
        label: 'ベンチの足元：A は球の入ったかごがある ↔ B はない',
        area: { x: 0.592, y: 0.843, width: 0.138, height: 0.129 },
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
  // 元：hard/7.jpeg A x36 y124 w621 h596、B は x+651
  {
    id: 'hard-7',
    level: 'hard',
    scene: '海の世界と仲間たち',
    imageA: 'img/spot-the-difference/hard/7-a.webp',
    imageB: 'img/spot-the-difference/hard/7-b.webp',
    width: 621,
    height: 596,
    differences: [
      {
        id: 'seaweed',
        label: 'ウミガメの甲羅の上：A は緑色の海藻が乗っている ↔ B は海藻がない',
        area: { x: 0.696, y: 0.205, width: 0.122, height: 0.077 },
      },
      {
        id: 'shellfish',
        label: 'ラッコが抱えているもの：A は二枚貝 ↔ B はピンク色のウニ',
        area: { x: 0.303, y: 0.574, width: 0.064, height: 0.064 },
      },
      {
        id: 'octopus',
        label: 'タコの色：A は赤 ↔ B は紫色',
        area: { x: 0.657, y: 0.621, width: 0.29, height: 0.238 },
      },
      {
        id: 'treasure',
        label: '底の宝箱：A は開いていて金貨が見える ↔ B は閉まっていて南京錠がついている',
        area: { x: 0.296, y: 0.755, width: 0.219, height: 0.211 },
      },
      {
        id: 'starfish',
        label: '左下の岩の上の大きいヒトデの色：A はオレンジ色 ↔ B は紫色',
        area: { x: 0.129, y: 0.836, width: 0.116, height: 0.129 },
      },
      {
        id: 'fish',
        label: '中央のしま模様の小魚の数：A は 6 ぴき ↔ B は 3 びき',
        area: { x: 0.475, y: 0.465, width: 0.253, height: 0.173 },
      },
      {
        id: 'crab',
        label: '底の砂の上のカニ：A は赤いカニがいる ↔ B はいない',
        area: { x: 0.589, y: 0.844, width: 0.148, height: 0.129 },
      },
      {
        id: 'anemone',
        label: '左のイソギンチャクの色：A はオレンジ色 ↔ B はピンク色',
        area: { x: 0.024, y: 0.629, width: 0.221, height: 0.196 },
      },
      {
        id: 'shell',
        label: '宝箱の右の砂の上：A はピンク色の貝がら ↔ B は灰色の石',
        area: { x: 0.535, y: 0.822, width: 0.053, height: 0.047 },
      },
      {
        id: 'small-starfish',
        label:
          '左下の岩の上の小さいヒトデ：A はオレンジ色のヒトデがいる ↔ B はいない（うすい跡だけ）',
        area: { x: 0.261, y: 0.921, width: 0.066, height: 0.055 },
      },
      {
        id: 'small-shell',
        label: 'カニの右の小さい貝がら：A はある ↔ B はない',
        area: { x: 0.758, y: 0.889, width: 0.047, height: 0.037 },
      },
    ],
  },
  // 元：hard/8.jpeg A x34 y131 w622 h592、B は x+652
  {
    id: 'hard-8',
    level: 'hard',
    scene: '里山の森の野生動物たち',
    imageA: 'img/spot-the-difference/hard/8-a.webp',
    imageB: 'img/spot-the-difference/hard/8-b.webp',
    width: 622,
    height: 592,
    differences: [
      {
        id: 'bird',
        label: 'シカの角の上：A は小鳥がとまっている ↔ B はいない',
        area: { x: 0.215, y: 0.264, width: 0.064, height: 0.078 },
      },
      {
        id: 'owl',
        label: '木の穴のフクロウ：A は目を閉じている ↔ B は目を開けている',
        area: { x: 0.778, y: 0.27, width: 0.1, height: 0.149 },
      },
      {
        id: 'fox',
        label: '中央のキツネ：A は丸まって眠っている ↔ B は起きてお座りしている',
        area: { x: 0.524, y: 0.385, width: 0.174, height: 0.196 },
      },
      {
        id: 'squirrel',
        label: 'リスが持っているもの：A は松ぼっくり ↔ B は赤い木の実',
        area: { x: 0.809, y: 0.507, width: 0.068, height: 0.068 },
      },
      {
        id: 'boarlet',
        label: 'イノシシの子どもの数：A は 3 頭 ↔ B は 2 頭',
        area: { x: 0.49, y: 0.591, width: 0.204, height: 0.166 },
      },
      {
        id: 'frog',
        label: '手前の川の石の上：A は緑色のカエルがいる ↔ B はいない',
        area: { x: 0.669, y: 0.804, width: 0.106, height: 0.101 },
      },
      {
        id: 'mushroom',
        label: '左下のキノコ：A は赤 ↔ B は黄色',
        area: { x: 0.029, y: 0.845, width: 0.132, height: 0.128 },
      },
      {
        id: 'tanuki-leaf',
        label: 'タヌキが持っている葉っぱ：A はオレンジ色 ↔ B は緑色',
        area: { x: 0.206, y: 0.733, width: 0.061, height: 0.061 },
      },
      {
        id: 'fallen-leaf',
        label: 'うさぎの左の落ち葉：A は 1 まい ↔ B は 2 まい',
        area: { x: 0.704, y: 0.753, width: 0.077, height: 0.074 },
      },
      {
        id: 'pebble',
        label: '手前の川の中：A は小さい石がある ↔ B はない',
        area: { x: 0.489, y: 0.946, width: 0.051, height: 0.034 },
      },
    ],
  },
  // 元：hard/9.jpeg A x36 y126 w620 h598、B は x+652
  {
    id: 'hard-9',
    level: 'hard',
    scene: 'オーストラリアの自然と動物たち',
    imageA: 'img/spot-the-difference/hard/9-a.webp',
    imageB: 'img/spot-the-difference/hard/9-b.webp',
    width: 620,
    height: 598,
    differences: [
      {
        id: 'sign',
        label: '左の案内看板の文字：A は「しぜんの森」 ↔ B は「どうぶつ園」',
        area: { x: 0.029, y: 0.502, width: 0.168, height: 0.087 },
      },
      {
        id: 'joey',
        label: 'カンガルーのお腹：A は赤ちゃんが顔を出している ↔ B はいない',
        area: { x: 0.315, y: 0.543, width: 0.076, height: 0.082 },
      },
      {
        id: 'kookaburra',
        label: '右上の木の枝の上：A は鳥がとまっている ↔ B はいない',
        area: { x: 0.829, y: 0.144, width: 0.139, height: 0.177 },
      },
      {
        id: 'cockatoo',
        label: '倒れた木の上：A は白いオウムがとまっている ↔ B はいない',
        area: { x: 0.819, y: 0.435, width: 0.139, height: 0.227 },
      },
      {
        id: 'platypus',
        label: 'カモノハシ：A は水の中を泳いでいる ↔ B は岩の上にいる',
        area: { x: 0.368, y: 0.716, width: 0.358, height: 0.246 },
      },
      {
        id: 'flower',
        label: '左下の草むらの花：A は赤 ↔ B は黄色',
        area: { x: 0.01, y: 0.729, width: 0.135, height: 0.094 },
      },
      {
        id: 'lizard',
        label: '右下の平らな石の上：A はトカゲがいる ↔ B はいない',
        area: { x: 0.745, y: 0.806, width: 0.148, height: 0.1 },
      },
      {
        id: 'small-flower',
        label: '左下の水辺の小さい花：A はうす紫色 ↔ B は黄色',
        area: { x: 0.226, y: 0.87, width: 0.097, height: 0.104 },
      },
    ],
  },
  // 元：hard/10.jpeg A x23 y129 w641 h604、B は x+657
  {
    id: 'hard-10',
    level: 'hard',
    scene: '菜の花畑とローカル線',
    imageA: 'img/spot-the-difference/hard/10-a.webp',
    imageB: 'img/spot-the-difference/hard/10-b.webp',
    width: 641,
    height: 604,
    differences: [
      {
        id: 'train',
        label: '電車の色：A は黄色 ↔ B は緑とクリーム色',
        area: { x: 0.209, y: 0.291, width: 0.39, height: 0.162 },
      },
      {
        id: 'swallow',
        label: '空のツバメ：A は 3 わ ↔ B は 1 わ',
        area: { x: 0.63, y: 0.099, width: 0.231, height: 0.149 },
      },
      {
        id: 'sign',
        label: '案内看板の文字：A は「菜の花まつり」 ↔ B は「春の里山」',
        area: { x: 0.387, y: 0.609, width: 0.134, height: 0.073 },
      },
      {
        id: 'dog',
        label: '女の子の前：A は柴犬が歩いている ↔ B は犬がいない',
        area: { x: 0.459, y: 0.811, width: 0.137, height: 0.169 },
      },
      {
        id: 'bicycle',
        label: '左の自転車：A は赤 ↔ B は青',
        area: { x: 0.103, y: 0.603, width: 0.237, height: 0.228 },
      },
      {
        id: 'tsukushi',
        label: '左下のつくし：A はたくさん ↔ B は 2 本',
        area: { x: 0.218, y: 0.805, width: 0.156, height: 0.175 },
      },
      {
        id: 'sparrow',
        label: '左はしの柵の柱の上：A は小鳥がとまっている ↔ B はいない',
        area: { x: 0.028, y: 0.583, width: 0.081, height: 0.066 },
      },
    ],
  },
  // 元：hard/11.jpeg A x23 y121 w641 h618、B は x+658
  {
    id: 'hard-11',
    level: 'hard',
    scene: 'たけのこ市と春祭り',
    imageA: 'img/spot-the-difference/hard/11-a.webp',
    imageB: 'img/spot-the-difference/hard/11-b.webp',
    width: 641,
    height: 618,
    differences: [
      {
        id: 'banner',
        label: 'のぼり旗の文字：A は「春まつり」 ↔ B は「たけのこ祭り」',
        area: { x: 0.306, y: 0.236, width: 0.106, height: 0.288 },
      },
      {
        id: 'kite',
        label: '空：A は凧が揚がっている ↔ B は凧がない',
        area: { x: 0.562, y: 0.097, width: 0.122, height: 0.154 },
      },
      {
        id: 'bamboo-shoot',
        label: '手前のかごのたけのこ：A は 5 本 ↔ B は 4 本',
        area: { x: 0.075, y: 0.761, width: 0.24, height: 0.129 },
      },
      {
        id: 'bird',
        label: '右の石灯籠の上：A は小鳥がとまっている ↔ B はいない',
        area: { x: 0.867, y: 0.369, width: 0.078, height: 0.058 },
      },
      {
        id: 'bike-basket',
        label: '自転車の前かご：A は青菜が入っている ↔ B はからっぽ',
        area: { x: 0.814, y: 0.589, width: 0.075, height: 0.081 },
      },
      {
        id: 'cherry',
        label: 'おばあさんの手提げかご：A は桜の枝がのぞいている ↔ B は桜がない',
        area: { x: 0.554, y: 0.647, width: 0.089, height: 0.117 },
      },
      {
        id: 'frog',
        label: '右下の石橋の上：A はカエルがいる ↔ B はいない',
        area: { x: 0.855, y: 0.78, width: 0.069, height: 0.058 },
      },
    ],
  },
  // 元：hard/12.jpeg A x34 y164 w622 h558、B は x+652
  {
    id: 'hard-12',
    level: 'hard',
    scene: '漁港の朝市',
    imageA: 'img/spot-the-difference/hard/12-a.webp',
    imageB: 'img/spot-the-difference/hard/12-b.webp',
    width: 622,
    height: 558,
    differences: [
      {
        id: 'seagull',
        label: '空のカモメ：A は 3 わ ↔ B は 1 わ',
        area: { x: 0.235, y: 0.043, width: 0.305, height: 0.125 },
      },
      {
        id: 'flag',
        label: '漁船の旗：A は赤 ↔ B は黄色',
        area: { x: 0.347, y: 0.161, width: 0.055, height: 0.054 },
      },
      {
        id: 'dried-fish',
        label: '左の干物：A は 4 ひき ↔ B は 3 びき',
        area: { x: 0.069, y: 0.509, width: 0.146, height: 0.122 },
      },
      {
        id: 'cap',
        label: 'おじいさんの帽子：A は白 ↔ B は紺色',
        area: { x: 0.254, y: 0.441, width: 0.096, height: 0.086 },
      },
      {
        id: 'watermelon',
        label: '手前の木箱の上：A はスイカがある ↔ B はない',
        area: { x: 0.54, y: 0.735, width: 0.106, height: 0.125 },
      },
      {
        id: 'sign',
        label: '屋台の看板の文字：A は「朝市」 ↔ B は「浜焼」',
        area: { x: 0.72, y: 0.269, width: 0.244, height: 0.108 },
      },
      {
        id: 'bicycle',
        label: '右奥の自転車：A は青 ↔ B は赤',
        area: { x: 0.817, y: 0.405, width: 0.17, height: 0.118 },
      },
      {
        id: 'lighthouse',
        label: '左はしの小さい灯台：A は白 ↔ B は赤',
        area: { x: 0.058, y: 0.229, width: 0.029, height: 0.068 },
      },
      {
        id: 'box',
        label: '右下の箱の中身：A は赤茶色の海の幸 ↔ B は緑色のきゅうり',
        area: { x: 0.817, y: 0.892, width: 0.151, height: 0.084 },
      },
    ],
  },
  // 元：hard/13.jpeg A x23 y163 w641 h570、B は x+657
  {
    id: 'hard-13',
    level: 'hard',
    scene: '河原でキャンプとバーベキュー',
    imageA: 'img/spot-the-difference/hard/13-a.webp',
    imageB: 'img/spot-the-difference/hard/13-b.webp',
    width: 641,
    height: 570,
    differences: [
      {
        id: 'tent',
        label: 'テントの色：A は緑色 ↔ B はオレンジ色',
        area: { x: 0.097, y: 0.207, width: 0.446, height: 0.256 },
      },
      {
        id: 'lantern',
        label: '左の木の枝：A はランタンが下がっている ↔ B はない',
        area: { x: 0.134, y: 0.158, width: 0.066, height: 0.147 },
      },
      {
        id: 'corn',
        label: 'コンロの上：A はとうもろこしがある ↔ B は野菜の串がある',
        area: { x: 0.362, y: 0.625, width: 0.106, height: 0.06 },
      },
      {
        id: 'cooler',
        label: '手前のクーラーボックス：A は赤 ↔ B は青',
        area: { x: 0.543, y: 0.649, width: 0.156, height: 0.161 },
      },
      {
        id: 'bucket',
        label: '手前の川の中：A はびんを冷やすバケツがある ↔ B はない',
        area: { x: 0.724, y: 0.779, width: 0.122, height: 0.168 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.774, y: 0.688, width: 0.097, height: 0.053 },
      },
      {
        id: 'heron',
        label: '右奥の川の岩の上：A は白いサギが立っている ↔ B はいない',
        area: { x: 0.863, y: 0.274, width: 0.083, height: 0.137 },
      },
      {
        id: 'chair',
        label: '左の椅子：A はベージュ ↔ B は緑色',
        area: { x: 0.047, y: 0.568, width: 0.147, height: 0.225 },
      },
      {
        id: 'cup',
        label: 'テーブルの手前のコップ：A はオレンジ色 ↔ B は黄色',
        area: { x: 0.646, y: 0.544, width: 0.037, height: 0.056 },
      },
      {
        id: 'trousers',
        label: 'おばあさんのズボン：A は茶色 ↔ B は青',
        area: { x: 0.471, y: 0.575, width: 0.078, height: 0.123 },
      },
      {
        id: 'tree-root',
        label: '左の木の根元：A は小さい道具がある ↔ B はない',
        area: { x: 0.122, y: 0.474, width: 0.05, height: 0.077 },
      },
    ],
  },
  // 元：hard/14.jpeg A x24 y153 w640 h585、B は x+657
  {
    id: 'hard-14',
    level: 'hard',
    scene: '実りの秋の稲刈り',
    imageA: 'img/spot-the-difference/hard/14-a.webp',
    imageB: 'img/spot-the-difference/hard/14-b.webp',
    width: 640,
    height: 585,
    differences: [
      {
        id: 'truck',
        label: '軽トラックの色：A は白 ↔ B は青',
        area: { x: 0.05, y: 0.304, width: 0.228, height: 0.147 },
      },
      {
        id: 'scarecrow',
        label: 'かかしの服：A は赤 ↔ B は青',
        area: { x: 0.259, y: 0.362, width: 0.172, height: 0.185 },
      },
      {
        id: 'dragonfly',
        label: '空の赤トンボ：A は 5 ひき ↔ B は 1 ぴき',
        area: { x: 0.431, y: 0.044, width: 0.362, height: 0.198 },
      },
      {
        id: 'sparrow',
        label: '稲を干す台の右はし：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.838, y: 0.342, width: 0.056, height: 0.058 },
      },
      {
        id: 'sign',
        label: '左下の立て看板の文字：A は「実りの秋」 ↔ B は「里山の秋」',
        area: { x: 0.034, y: 0.663, width: 0.178, height: 0.109 },
      },
      {
        id: 'dog',
        label: 'おじいさんの横：A は柴犬が歩いている ↔ B は犬がいない',
        area: { x: 0.253, y: 0.752, width: 0.156, height: 0.191 },
      },
      {
        id: 'persimmon',
        label: '手前の大きいかごの柿：A はたくさん ↔ B は 2 こ',
        area: { x: 0.753, y: 0.8, width: 0.141, height: 0.082 },
      },
      {
        id: 'girl',
        label: '右奥の女の子の服：A は黄色と青 ↔ B はピンク色と紺色',
        area: { x: 0.859, y: 0.533, width: 0.119, height: 0.195 },
      },
      {
        id: 'hand-persimmon',
        label: 'おばあさんが手に持っている柿：A は 4 こ ↔ B は 1 こ',
        area: { x: 0.569, y: 0.615, width: 0.1, height: 0.075 },
      },
    ],
  },
  // 元：hard/15.jpeg A x23 y145 w641 h593、B は x+658
  {
    id: 'hard-15',
    level: 'hard',
    scene: '紅葉の山できのこ狩り',
    imageA: 'img/spot-the-difference/hard/15-a.webp',
    imageB: 'img/spot-the-difference/hard/15-b.webp',
    width: 641,
    height: 593,
    differences: [
      {
        id: 'sign',
        label: '左の案内看板の文字：A は「きのこ山」 ↔ B は「紅葉の森」',
        area: { x: 0.041, y: 0.506, width: 0.172, height: 0.091 },
      },
      {
        id: 'bird',
        label: '左下の丸太の上：A は小鳥がとまっている ↔ B はいない',
        area: { x: 0.097, y: 0.742, width: 0.147, height: 0.111 },
      },
      {
        id: 'dragonfly',
        label: '空の赤トンボ：A は 3 びき ↔ B は 1 ぴき',
        area: { x: 0.587, y: 0.098, width: 0.137, height: 0.135 },
      },
      {
        id: 'bell',
        label: '右奥の東屋の中：A は鐘が下がっている ↔ B はない',
        area: { x: 0.839, y: 0.342, width: 0.037, height: 0.091 },
      },
      {
        id: 'jacket',
        label: 'おばあさんの上着：A はベージュ ↔ B は紫色',
        area: { x: 0.524, y: 0.398, width: 0.193, height: 0.324 },
      },
      {
        id: 'mushroom',
        label: '丸太の上のかごのきのこ：A はたくさん ↔ B は少ない',
        area: { x: 0.721, y: 0.658, width: 0.109, height: 0.071 },
      },
      {
        id: 'rucksack',
        label: '丸太の上のリュック：A は赤 ↔ B は緑色',
        area: { x: 0.811, y: 0.648, width: 0.131, height: 0.169 },
      },
      {
        id: 'grandpa',
        label: 'おじいさんの上着：A は緑色 ↔ B は黄土色',
        area: { x: 0.237, y: 0.411, width: 0.125, height: 0.172 },
      },
      {
        id: 'girl',
        label: '女の子の上着：A はオレンジ色 ↔ B はピンク色',
        area: { x: 0.378, y: 0.462, width: 0.094, height: 0.132 },
      },
      {
        id: 'boy-bag',
        label: '男の子のリュック：A は赤 ↔ B は青緑色',
        area: { x: 0.368, y: 0.671, width: 0.062, height: 0.118 },
      },
      {
        id: 'boy-shoes',
        label: '男の子の靴：A は青 ↔ B は赤',
        area: { x: 0.365, y: 0.847, width: 0.115, height: 0.054 },
      },
    ],
  },
  // 元：hard/16.jpeg A x23 y141 w640 h598、B は x+658
  {
    id: 'hard-16',
    level: 'hard',
    scene: '雪の神社で初詣',
    imageA: 'img/spot-the-difference/hard/16-a.webp',
    imageB: 'img/spot-the-difference/hard/16-b.webp',
    width: 640,
    height: 598,
    differences: [
      {
        id: 'banner',
        label: 'のぼり旗の文字：A は「初詣」 ↔ B は「迎春」',
        area: { x: 0.259, y: 0.306, width: 0.078, height: 0.206 },
      },
      {
        id: 'stall-sign',
        label: '右奥の屋台の看板：A は「甘酒」 ↔ B は「お汁粉」',
        area: { x: 0.759, y: 0.341, width: 0.231, height: 0.074 },
      },
      {
        id: 'ema',
        label: '左の絵馬掛け：A は絵馬がたくさん ↔ B は 2 まいだけ',
        area: { x: 0.056, y: 0.418, width: 0.175, height: 0.157 },
      },
      {
        id: 'snowman',
        label: '左下の石灯籠の台：A は小さな雪だるまがある ↔ B はない',
        area: { x: 0.144, y: 0.736, width: 0.094, height: 0.11 },
      },
      {
        id: 'sparrow',
        label: '右上の松の枝：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.819, y: 0.13, width: 0.081, height: 0.077 },
      },
      {
        id: 'earmuffs',
        label: '女の子の耳あて：A は赤 ↔ B は黄色',
        area: { x: 0.497, y: 0.669, width: 0.097, height: 0.087 },
      },
      {
        id: 'muffler',
        label: '柴犬の首元：A は赤いマフラー ↔ B はマフラーがない',
        area: { x: 0.672, y: 0.816, width: 0.081, height: 0.084 },
      },
      {
        id: 'customer',
        label: '屋台の前の人の上着：A は青 ↔ B は茶色',
        area: { x: 0.775, y: 0.421, width: 0.053, height: 0.147 },
      },
      {
        id: 'stall-pot',
        label: '屋台のなべと店員：A は赤い服とピンク色のなべ ↔ B は紫色の服と黒っぽいなべ',
        area: { x: 0.83, y: 0.416, width: 0.098, height: 0.082 },
      },
      {
        id: 'stall-board',
        label: '屋台の横の立て看板：A は白と赤 ↔ B は紫色',
        area: { x: 0.93, y: 0.482, width: 0.058, height: 0.097 },
      },
    ],
  },
  // 元：hard/17.jpeg A x24 y161 w641 h579、B は x+657
  {
    id: 'hard-17',
    level: 'hard',
    scene: '年末のもちつき大会',
    imageA: 'img/spot-the-difference/hard/17-a.webp',
    imageB: 'img/spot-the-difference/hard/17-b.webp',
    width: 641,
    height: 579,
    differences: [
      {
        id: 'sign',
        label: 'テントの看板の文字：A は「もちつき大会」 ↔ B は「年末もちつき」',
        area: { x: 0.599, y: 0.135, width: 0.318, height: 0.093 },
      },
      {
        id: 'kadomatsu',
        label: '左奥の門の横：A は門松がある ↔ B はない',
        area: { x: 0.037, y: 0.294, width: 0.1, height: 0.245 },
      },
      {
        id: 'bicycle',
        label: '左下の自転車：A は赤 ↔ B は青',
        area: { x: 0.025, y: 0.715, width: 0.259, height: 0.259 },
      },
      {
        id: 'sparrow',
        label: '左下の柵の柱の上：A はスズメがとまっている ↔ B はいない',
        area: { x: 0.318, y: 0.687, width: 0.081, height: 0.076 },
      },
      {
        id: 'mikan',
        label: '手前のかごのみかん：A は 5 こ ↔ B は 1 こ',
        area: { x: 0.596, y: 0.708, width: 0.128, height: 0.09 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.799, y: 0.836, width: 0.094, height: 0.069 },
      },
      {
        id: 'steamer',
        label: '奥のせいろ：A は 2 段 ↔ B は 1 段',
        area: { x: 0.683, y: 0.314, width: 0.112, height: 0.097 },
      },
      {
        id: 'kneader',
        label: 'もちを返す人の服：A は緑色 ↔ B は茶色',
        area: { x: 0.537, y: 0.428, width: 0.14, height: 0.169 },
      },
      {
        id: 'far-people',
        label: 'テントの奥の 2 人の服：A は青と赤 ↔ B は緑色と紫色',
        area: { x: 0.871, y: 0.304, width: 0.109, height: 0.121 },
      },
      {
        id: 'girl',
        label: '手前の女の子の服：A は黄色 ↔ B はピンク色',
        area: { x: 0.64, y: 0.649, width: 0.087, height: 0.059 },
      },
    ],
  },
  // 元：hard/18.jpeg A x23 y141 w641 h594、B は x+658
  {
    id: 'hard-18',
    level: 'hard',
    scene: '街の焼きたてパン屋さん',
    imageA: 'img/spot-the-difference/hard/18-a.webp',
    imageB: 'img/spot-the-difference/hard/18-b.webp',
    width: 641,
    height: 594,
    differences: [
      {
        id: 'sign',
        label: '吊り下げ看板の文字：A は「焼きたてパン」 ↔ B は「天然酵母パン」',
        area: { x: 0.178, y: 0.111, width: 0.268, height: 0.135 },
      },
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 8 時 ↔ B は 11 時',
        area: { x: 0.587, y: 0.158, width: 0.1, height: 0.114 },
      },
      {
        id: 'hat',
        label: 'パン職人さんの帽子：A は青い線がある ↔ B は真っ白',
        area: { x: 0.181, y: 0.253, width: 0.119, height: 0.104 },
      },
      {
        id: 'baguette',
        label: '左下のかごのフランスパン：A は 4 本 ↔ B は 2 本',
        area: { x: 0.034, y: 0.68, width: 0.193, height: 0.172 },
      },
      {
        id: 'melon-pan',
        label: '丸いかごのメロンパン：A は 6 こ ↔ B は 4 こ',
        area: { x: 0.218, y: 0.653, width: 0.206, height: 0.125 },
      },
      {
        id: 'tray',
        label: 'おじいさんのトレイの上：A はクロワッサン ↔ B はサンドイッチ',
        area: { x: 0.736, y: 0.687, width: 0.125, height: 0.091 },
      },
      {
        id: 'ornament',
        label: '右上の棚の飾り：A は緑色の植木 ↔ B は赤いニワトリの置物',
        area: { x: 0.874, y: 0.108, width: 0.097, height: 0.104 },
      },
      {
        id: 'boy',
        label: '男の子の服：A は青 ↔ B は緑色',
        area: { x: 0.674, y: 0.552, width: 0.103, height: 0.108 },
      },
    ],
  },
  // 元：hard/19.jpeg A x23 y132 w641 h607、B は x+657
  {
    id: 'hard-19',
    level: 'hard',
    scene: '下町のラーメン屋さん',
    imageA: 'img/spot-the-difference/hard/19-a.webp',
    imageB: 'img/spot-the-difference/hard/19-b.webp',
    width: 641,
    height: 607,
    differences: [
      {
        id: 'lantern',
        label: '赤い提灯の文字：A は「ラーメン」 ↔ B は「中華そば」',
        area: { x: 0.655, y: 0.152, width: 0.115, height: 0.208 },
      },
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 12 時 ↔ B は 7 時',
        area: { x: 0.839, y: 0.142, width: 0.115, height: 0.125 },
      },
      {
        id: 'menu',
        label: '壁の「ギョーザ」の札：A は黄色 ↔ B はピンク色',
        area: { x: 0.874, y: 0.293, width: 0.047, height: 0.122 },
      },
      {
        id: 'pitcher',
        label: 'カウンターの水差し：A は青 ↔ B は黄色',
        area: { x: 0.568, y: 0.586, width: 0.1, height: 0.155 },
      },
      {
        id: 'sauce',
        label: 'おじいさんの前の調味料：A は赤 ↔ B は緑色',
        area: { x: 0.337, y: 0.797, width: 0.053, height: 0.102 },
      },
      {
        id: 'gyoza',
        label: '手前のお皿のギョーザ：A は 6 こ ↔ B は 4 こ',
        area: { x: 0.368, y: 0.84, width: 0.197, height: 0.129 },
      },
      {
        id: 'naruto',
        label: 'おじいさんのラーメン：A はナルトがある ↔ B はナルトがなく、ねぎがある',
        area: { x: 0.218, y: 0.83, width: 0.056, height: 0.049 },
      },
      {
        id: 'mother',
        label: '手前の女の人の服：A は黄色 ↔ B はピンク色',
        area: { x: 0.733, y: 0.731, width: 0.184, height: 0.181 },
      },
    ],
  },
  // 元：hard/20.jpeg A x24 y161 w640 h574、B は x+658
  {
    id: 'hard-20',
    level: 'hard',
    scene: 'おうちですき焼き',
    imageA: 'img/spot-the-difference/hard/20-a.webp',
    imageB: 'img/spot-the-difference/hard/20-b.webp',
    width: 640,
    height: 574,
    differences: [
      {
        id: 'clock',
        label: '壁掛け時計の時刻：A は 6 時 ↔ B は 8 時',
        area: { x: 0.284, y: 0.105, width: 0.103, height: 0.122 },
      },
      {
        id: 'stove',
        label: '卓上コンロ：A は赤 ↔ B は緑色',
        area: { x: 0.341, y: 0.638, width: 0.322, height: 0.171 },
      },
      {
        id: 'meat',
        label: '手前の大皿のお肉：A はたくさん ↔ B は 3 まい',
        area: { x: 0.237, y: 0.787, width: 0.234, height: 0.153 },
      },
      {
        id: 'tofu',
        label: '手前のお皿の豆腐：A は 7 こ ↔ B は 3 こ',
        area: { x: 0.497, y: 0.787, width: 0.169, height: 0.136 },
      },
      {
        id: 'girl',
        label: '女の子の服：A は黄色 ↔ B はピンク色',
        area: { x: 0.537, y: 0.432, width: 0.119, height: 0.125 },
      },
      {
        id: 'teapot',
        label: '左下の急須：A は茶色 ↔ B は青',
        area: { x: 0.075, y: 0.794, width: 0.141, height: 0.171 },
      },
      {
        id: 'cat',
        label: '右奥の畳の上：A は三毛ねこが眠っている ↔ B はねこがいない',
        area: { x: 0.859, y: 0.53, width: 0.128, height: 0.101 },
      },
      {
        id: 'shelf',
        label: '左の棚の上：A は写真立てと鏡 ↔ B はガラスのケースに入った花',
        area: { x: 0.003, y: 0.31, width: 0.125, height: 0.157 },
      },
      {
        id: 'shiitake',
        label: 'なべのしいたけ：A は白い切れ目がある ↔ B は切れ目がない',
        area: { x: 0.487, y: 0.582, width: 0.087, height: 0.066 },
      },
    ],
  },
  // 元：hard/21.jpeg A x23 y125 w640 h609、B は x+658
  {
    id: 'hard-21',
    level: 'hard',
    scene: '港のフェリーと漁船',
    imageA: 'img/spot-the-difference/hard/21-a.webp',
    imageB: 'img/spot-the-difference/hard/21-b.webp',
    width: 640,
    height: 609,
    differences: [
      {
        id: 'seagull',
        label: '空のカモメ：A は 4 わ ↔ B は 1 わ',
        area: { x: 0.188, y: 0.108, width: 0.434, height: 0.138 },
      },
      {
        id: 'lighthouse',
        label: '奥の灯台：A は赤 ↔ B は白',
        area: { x: 0.581, y: 0.204, width: 0.059, height: 0.151 },
      },
      {
        id: 'funnel',
        label: 'フェリーの煙突：A は赤 ↔ B は黄色',
        area: { x: 0.194, y: 0.289, width: 0.056, height: 0.072 },
      },
      {
        id: 'sign',
        label: '倉庫の看板の文字：A は「かもめ港」 ↔ B は「みなと港」',
        area: { x: 0.816, y: 0.384, width: 0.159, height: 0.056 },
      },
      {
        id: 'truck',
        label: '左の軽トラック：A は白 ↔ B は青',
        area: { x: 0.05, y: 0.601, width: 0.322, height: 0.227 },
      },
      {
        id: 'box',
        label: '手前の魚の木箱：A は 4 つ ↔ B は 1 つ',
        area: { x: 0.194, y: 0.778, width: 0.253, height: 0.194 },
      },
      {
        id: 'bandana',
        label: '柴犬の首元：A は赤いバンダナ ↔ B はバンダナがない',
        area: { x: 0.459, y: 0.851, width: 0.078, height: 0.053 },
      },
      {
        id: 'worker',
        label: '倉庫の前で箱を運ぶ人：A は青い前かけ ↔ B は茶色の上着',
        area: { x: 0.747, y: 0.535, width: 0.075, height: 0.144 },
      },
      {
        id: 'awning',
        label: '漁船の日よけ：A は緑色 ↔ B はオレンジ色',
        area: { x: 0.703, y: 0.46, width: 0.059, height: 0.033 },
      },
      {
        id: 'roof',
        label: '倉庫の屋根：A は灰色 ↔ B は赤茶色',
        area: { x: 0.906, y: 0.309, width: 0.091, height: 0.072 },
      },
    ],
  },
  // 元：hard/22.jpeg A x24 y132 w640 h603、B は x+658
  {
    id: 'hard-22',
    level: 'hard',
    scene: '空港の展望デッキ',
    imageA: 'img/spot-the-difference/hard/22-a.webp',
    imageB: 'img/spot-the-difference/hard/22-b.webp',
    width: 640,
    height: 603,
    differences: [
      {
        id: 'plane',
        label: '左上の空：A は飛行機が飛んでいる ↔ B はいない',
        area: { x: 0.247, y: 0.119, width: 0.172, height: 0.063 },
      },
      {
        id: 'tail',
        label: '大きい飛行機の尾：A は赤 ↔ B は黄色',
        area: { x: 0.55, y: 0.229, width: 0.119, height: 0.153 },
      },
      {
        id: 'helicopter',
        label: 'ヘリコプター：A は赤 ↔ B は青',
        area: { x: 0.741, y: 0.259, width: 0.234, height: 0.116 },
      },
      {
        id: 'tractor',
        label: '荷物を引く車：A は黄色 ↔ B は赤',
        area: { x: 0.559, y: 0.534, width: 0.181, height: 0.116 },
      },
      {
        id: 'windsock',
        label: '右の吹き流し：A はオレンジと白のしま ↔ B は黄色',
        area: { x: 0.838, y: 0.385, width: 0.134, height: 0.119 },
      },
      {
        id: 'sign',
        label: '右下の看板の文字：A は「展望デッキ」 ↔ B は「ひこうき広場」',
        area: { x: 0.794, y: 0.713, width: 0.172, height: 0.106 },
      },
      {
        id: 'binoculars',
        label: 'おじいさんの双眼鏡：A は目に当ててのぞいている ↔ B は手に持っている',
        area: { x: 0.103, y: 0.64, width: 0.203, height: 0.245 },
      },
      {
        id: 'cardigan',
        label: 'おばあさんの上着：A は紫色 ↔ B はピンク色',
        area: { x: 0.308, y: 0.756, width: 0.17, height: 0.182 },
      },
      {
        id: 'boy',
        label: '男の子の服のしま：A は黄色 ↔ B は水色',
        area: { x: 0.547, y: 0.73, width: 0.097, height: 0.129 },
      },
      {
        id: 'girl',
        label: '女の子の上の服：A はピンク色 ↔ B はオレンジ色',
        area: { x: 0.645, y: 0.713, width: 0.089, height: 0.086 },
      },
      {
        id: 'wing-tip',
        label: '飛行機のつばさの先：A は赤 ↔ B は黄色',
        area: { x: 0.769, y: 0.418, width: 0.053, height: 0.03 },
      },
    ],
  },
  // 元：hard/23.jpeg A x23 y121 w641 h618、B は x+657
  {
    id: 'hard-23',
    level: 'hard',
    scene: '運動会の玉入れ',
    imageA: 'img/spot-the-difference/hard/23-a.webp',
    imageB: 'img/spot-the-difference/hard/23-b.webp',
    width: 641,
    height: 618,
    differences: [
      {
        id: 'tent',
        label: 'テントの文字：A は「町民運動会」 ↔ B は「秋の運動会」',
        area: { x: 0.162, y: 0.275, width: 0.259, height: 0.068 },
      },
      {
        id: 'score',
        label: '得点板：A は紅組 50・白組 40 ↔ B は紅組 30・白組 20',
        area: { x: 0.349, y: 0.382, width: 0.122, height: 0.091 },
      },
      {
        id: 'flag',
        label: '玉入れのかごの上の旗：A は赤 ↔ B は黄色',
        area: { x: 0.543, y: 0.142, width: 0.087, height: 0.078 },
      },
      {
        id: 'megaphone',
        label: '左の係の人のメガホン：A は赤 ↔ B は青',
        area: { x: 0.197, y: 0.447, width: 0.1, height: 0.074 },
      },
      {
        id: 'hachimaki',
        label: 'おばあさんのはちまき：A は赤 ↔ B は白',
        area: { x: 0.736, y: 0.641, width: 0.144, height: 0.074 },
      },
      {
        id: 'drum',
        label: '左下のシートの横：A は太鼓とバチがある ↔ B はない',
        area: { x: 0.237, y: 0.835, width: 0.15, height: 0.146 },
      },
      {
        id: 'bird',
        label: '右のネットの上：A は小鳥が飛んでいる ↔ B はいない',
        area: { x: 0.811, y: 0.243, width: 0.081, height: 0.081 },
      },
      {
        id: 'clapper',
        label: '左下で手をたたく人の服：A は黄色 ↔ B はピンク色',
        area: { x: 0.078, y: 0.754, width: 0.156, height: 0.188 },
      },
      {
        id: 'school-clock',
        label: '校舎の屋上：A は時計がある ↔ B はない',
        area: { x: 0.112, y: 0.113, width: 0.047, height: 0.049 },
      },
    ],
  },
  // 元：hard/24.jpeg A x23 y155 w641 h578、B は x+657
  {
    id: 'hard-24',
    level: 'hard',
    scene: 'みんなでボウリング',
    imageA: 'img/spot-the-difference/hard/24-a.webp',
    imageB: 'img/spot-the-difference/hard/24-b.webp',
    width: 641,
    height: 578,
    differences: [
      {
        id: 'banner',
        label: '左奥の横断幕の文字：A は「ボウリング大会」 ↔ B は「市民ボウリング」',
        area: { x: 0.078, y: 0.17, width: 0.312, height: 0.1 },
      },
      {
        id: 'monitor',
        label: '天井のモニターの文字：A は「大会」 ↔ B は「練習」',
        area: { x: 0.59, y: 0.076, width: 0.147, height: 0.131 },
      },
      {
        id: 'ball',
        label: 'おじいさんが投げた玉：A は赤 ↔ B は青',
        area: { x: 0.468, y: 0.817, width: 0.115, height: 0.128 },
      },
      {
        id: 'bottle',
        label: 'テーブルの上の水筒：A は青 ↔ B はオレンジ色',
        area: { x: 0.374, y: 0.606, width: 0.056, height: 0.114 },
      },
      {
        id: 'cardigan',
        label: 'おばあさんの上着：A はピンク色 ↔ B は紫色',
        area: { x: 0.119, y: 0.526, width: 0.14, height: 0.183 },
      },
      {
        id: 'bag',
        label: '左下の床のかばん：A は赤 ↔ B は緑色',
        area: { x: 0.05, y: 0.772, width: 0.153, height: 0.163 },
      },
      {
        id: 'trophy',
        label: '右はしの台の上：A は金色のトロフィーがある ↔ B はない',
        area: { x: 0.892, y: 0.318, width: 0.081, height: 0.111 },
      },
    ],
  },
] as const satisfies readonly SpotPuzzle[]
