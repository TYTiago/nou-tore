import type { BoardArrangement, ShapePuzzleLevelId } from './types'

/** 出題数の選択肢（1 問に時間がかかるため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [3, 5, 10]

/** レベルごとの枠の大きさ・ピースの数・ピースの幅と高さの最小（マス）。問題データの検査に使う */
export const LEVEL_RULES: Readonly<
  Record<
    ShapePuzzleLevelId,
    {
      readonly size: number
      readonly minPieces: number
      readonly maxPieces: number
      readonly minPieceCells: number
    }
  >
> = {
  easy: { size: 3, minPieces: 2, maxPieces: 3, minPieceCells: 1 },
  normal: { size: 4, minPieces: 4, maxPieces: 4, minPieceCells: 2 },
  hard: { size: 5, minPieces: 5, maxPieces: 6, minPieceCells: 2 },
}

/** ドラッグを離した位置から、これより遠い所には置かない（マス） */
export const SNAP_DISTANCE = 1.5

// ---- 大きさと並べ方（px。layout.ts の計算で使うため、CSS のトークンではなくここに置く） ----

/** 1 マスの最大 */
export const MAX_CELL = 140
/** 枠の線の太さ */
export const FRAME_LINE = 3
/** 置き場のピースどうしの間。小さいピースが MIN_PIECE_PX を下回るときだけ TRAY_GAP_MIN にする */
export const TRAY_GAP = 24
export const TRAY_GAP_MIN = 8
export const MIN_PIECE_PX = 80
/** 「わく」「ピース」の行の高さ（縦書きのときは幅）。文字 28px（--font-size-small）× 行の高さ 1.2 ＋ すき間 8px */
export const LABEL_SIZE = 42
/** 枠と置き場の間。stacked・low では、この間に加えて「ピース」の名前も入る */
export const BOARD_GAP: Readonly<Record<BoardArrangement, number>> = {
  side: 48,
  stacked: 24,
  low: 24,
}

/** 枠の中の点線（区切りの手がかり・離したときに置かれる位置）の太さと、線・すき間の長さ */
export const GUIDE_LINE = 3
export const GUIDE_DASH = '10 8'
export const PREVIEW_LINE = 6
export const PREVIEW_DASH = '12 8'

/** ピースの線の太さ */
export const PIECE_LINE = 3
export const SELECTED_LINE = 6
/** ピースの色の数（tokens.css の --color-shape-1〜6） */
export const PIECE_COLOR_COUNT = 6

// ---- 文言 ----

export const FRAME_INSTRUCTION = 'ピースを ぜんぶ 使って、わくを うめてください'
export const FRAME_LABEL = 'わく'
export const TRAY_LABEL = 'ピース'
export const RETURN_ALL_LABEL = 'ぜんぶ もどす'
export const REVEAL_LABEL = 'こたえを 見る'
export const REVEAL_CONFIRM_MESSAGE = 'こたえを 見ますか？'
export const REVEAL_CONFIRM_LABEL = '見る'
export const REVEAL_CANCEL_LABEL = 'もどる'
