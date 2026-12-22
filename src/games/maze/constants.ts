import type { MazeLevelId, MazeSize } from './types'

/** レベルごとのめいろの大きさ（マスの数を増やさず、1 マスを大きく描く） */
export const MAZE_SIZES: Readonly<Record<MazeLevelId, MazeSize>> = {
  easy: { cols: 4, rows: 3, minPathCells: 6 },
  normal: { cols: 6, rows: 4, minPathCells: 10 },
  // 段は増やさない（5 段にすると、ブラウザのバーで高さが減った画面で 1 マス 80px が入らない）
  hard: { cols: 8, rows: 4, minPathCells: 16 },
}

/** 出題数の選択肢（めいろは 1 問に時間がかかるため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [3, 5, 10]

/** 条件を満たすめいろを作り直す上限 */
export const MAX_GENERATION_ATTEMPTS = 50

/** ゴールのマスの中心からこの距離（マス単位）以内に来たらゴール */
export const GOAL_REACH = 0.35

/**
 * 線の途中で、角（線の端のマス）までこの距離以内なら、角の先の線にも乗り移れる。
 * 指が角の内側を通っても（角を切っても）曲がれるようにする
 */
export const CORNER_TOLERANCE = 0.35

// ---- 盤面の見た目（すべてマス単位。画面の大きさに合わせて一緒に拡大される） ----

/** めいろの左の余白。「スタート」の文字を置く */
export const BOARD_MARGIN_LEFT = 1.3
/** めいろの右の余白。おみせの絵と「おみせ」の文字を置く */
export const BOARD_MARGIN_RIGHT = 1.5
/** めいろの上下の余白（壁の線が盤面の端で切れないように） */
export const BOARD_MARGIN_Y = 0.1
/** 壁の線の太さ（1 マス 100px で 8px） */
export const WALL_WIDTH = 0.08
/** 道筋の線の太さ */
export const TRAIL_WIDTH = 0.14
/** くだものの台の大きさ（1 マス 83px（1024px 幅のむずかしい）でも 64px 以上） */
export const FRUIT_SIZE = 0.78
/** くだものの当たり判定の半径（見た目より大きく、マスいっぱい） */
export const FRUIT_HIT_RADIUS = 0.5
/** くだものの絵文字の大きさ（台に対する割合）と、上下の位置の補正 */
export const FRUIT_EMOJI_SCALE = 0.68
export const FRUIT_EMOJI_DY = 0.03
/** くだものの台の枠の太さ（ふだん／掴んでいる間） */
export const FRUIT_BORDER_WIDTH = 0.05
export const FRUIT_GRABBED_BORDER_WIDTH = 0.08
/** くだものの台の下の影のずれ（ボタンと同じ「押せるもの」の見た目） */
export const FRUIT_SHADOW_OFFSET = 0.06
/** 道筋の点線の、点と点の間隔 */
export const TRAIL_DOT_GAP = 0.25
/** おみせの絵の大きさ（下に「おみせ」の文字を置くため、1 マスより小さくする） */
export const SHOP_SIZE = 0.65
/** おみせの絵の中心（ゴールのマスの中心から右・上へ） */
export const SHOP_OFFSET_X = 0.5 + BOARD_MARGIN_RIGHT / 2
export const SHOP_OFFSET_Y = -0.15
/** 「おみせ」の文字の中心（ゴールのマスの中心から下へ） */
export const SHOP_LABEL_OFFSET_Y = 0.38
/** 「おみせ」の文字の中心（ゴールのマスの中心から右へ。くだものと重ならないよう、絵より少し右） */
export const SHOP_LABEL_OFFSET_X = SHOP_OFFSET_X + 0.1
/**
 * ゴールしたあとのくだものの位置（ゴールのマスの中心から右へ）。
 * 出口の上、おみせの入口の高さに置き、おみせの絵・「おみせ」の文字と重ならないようにする
 */
export const SHOP_FRUIT_OFFSET_X = 0.5

/** 盤の上に重ねる文字 */
export const START_LABEL = 'スタート'
export const SHOP_LABEL = 'おみせ'

// ---- 縦長の盤（せまい画面）の見た目。縦と横を入れかえて表示し、スタートを上・おみせを下に置く ----

/** 縦長の盤の左右の余白。スタート・ゴールが端の列でも「スタート」「おみせ」の文字が大きくはみ出さないように */
export const VERTICAL_MARGIN_X = 0.4
/** 縦長の盤の上の余白。「スタート」の文字を置く */
export const VERTICAL_MARGIN_TOP = 1.0
/** 縦長の盤の下の余白。おみせの絵と、その下の「おみせ」の文字を置く */
export const VERTICAL_MARGIN_BOTTOM = 1.9
/** おみせの絵の中心（ゴールのマスの中心から下へ。横長の盤の右へのずれと同じ） */
export const VERTICAL_SHOP_OFFSET_Y = SHOP_OFFSET_X
/** 「おみせ」の文字の中心（ゴールのマスの中心から下へ。絵の下） */
export const VERTICAL_SHOP_LABEL_OFFSET_Y = VERTICAL_SHOP_OFFSET_Y + 0.65
/** ゴールしたあとのくだものの位置（ゴールのマスの中心から下へ。ゴールの下の出口の上） */
export const VERTICAL_SHOP_FRUIT_OFFSET_Y = SHOP_FRUIT_OFFSET_X
