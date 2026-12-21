import type { DotCopyLevelId, DotCopyLevelSetting } from './types'

/** レベルごとの点の数・お手本の線の本数・ななめの線を使うか */
export const LEVEL_SETTINGS: Readonly<Record<DotCopyLevelId, DotCopyLevelSetting>> = {
  easy: { size: 3, minLines: 2, maxLines: 3, diagonal: false },
  normal: { size: 4, minLines: 4, maxLines: 5, diagonal: true },
  hard: { size: 5, minLines: 6, maxLines: 7, diagonal: true },
}

/** 出題数の選択肢（1 問に時間がかかるため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [3, 5, 10]

/** 条件を満たすお手本を作り直す上限 */
export const MAX_GENERATION_ATTEMPTS = 50

// ---- 盤の見た目（すべて点の座標。点と点の間かく ＝ 1。盤と一緒に拡大される） ----

/** 点のまわりの余白 */
export const BOARD_MARGIN = 0.4
/** 点の半径（間かく 80px で直径 約 26px） */
export const DOT_RADIUS = 0.16
/** 選んだ点・スワイプ中の点の半径 */
export const SELECTED_DOT_RADIUS = 0.26
/** 選んだ点のまわりの輪（色だけで伝えないため） */
export const SELECTED_RING_RADIUS = 0.36
export const SELECTED_RING_WIDTH = 0.05
/** 線の太さ（間かく 80px で 約 10px） */
export const LINE_WIDTH = 0.12
/** スワイプ中の仮の線の点線 */
export const PREVIEW_DASH = '0.15 0.12'

// ---- 操作 ----

/** 点の当たり判定（指を置いたとき）。直径をほぼ点の間かくと同じにし、となりの点と重ならない */
export const TAP_HIT_RADIUS = 0.49
/**
 * スワイプ中に点にふれたとみなす距離。
 * ななめに動かしたときの、となりの横・縦の点までの距離（約 0.71）の半分より小さくする
 */
export const SWIPE_HIT_RADIUS = 0.35
/** スワイプの道のりを調べる間かく（指を速く動かしても点を飛ばさない） */
export const SWIPE_SAMPLE_STEP = 0.1

// ---- 文言 ----

/** 上の段の指示文（どの問題でも同じ） */
export const FRAME_INSTRUCTION = 'おてほんと 同じ 形を かいてください'
/** 盤の名前 */
export const MODEL_LABEL = 'おてほん'
export const DRAW_LABEL = 'ここに かく'
/** できたときの見出し */
export const CLEAR_TITLE = 'できました！'
/** ボタン */
export const UNDO_LABEL = '1つ もどす'
export const CLEAR_LABEL = 'ぜんぶ けす'
