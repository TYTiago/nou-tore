import { nextTick } from 'vue'
import { REVEAL_MARGIN_PX, revealScrollDelta, unionRange } from '@/utils/scroll'

/**
 * 指定した要素がまとめて画面に入るよう、必要な分だけ画面全体をスクロールする。
 * 答えたあとの正誤の表示と「次へ」が画面の外に隠れたままにならないようにするために使う。
 * ふだんは短くなめらかに動き、動きを減らす設定の端末では動きなしで移動する（base.css の scroll-behavior）。
 */
export function useRevealInView() {
  /**
   * DOM の更新を待ってから、getTargets() の要素をまとめて画面に入れる。
   * 要素は更新のあとに取り出す（v-if で出る要素・v-if／v-else で入れかわる要素も正しく読めるように）。
   * instant：なめらかに動かさず、すぐに移動する（順番おぼえで光り始める前など）
   * prefer：まとめて画面に入らないとき、上（top）と下（bottom）のどちらの端を見せるか
   */
  async function reveal(
    getTargets: () => readonly (Element | null | undefined)[],
    { instant = false, prefer = 'top' }: { instant?: boolean; prefer?: 'top' | 'bottom' } = {},
  ): Promise<void> {
    await nextTick()
    const range = unionRange(
      getTargets()
        .filter((target): target is Element => target != null)
        .map((target) => target.getBoundingClientRect()),
    )
    if (!range) return
    const delta = revealScrollDelta(range, window.innerHeight, REVEAL_MARGIN_PX, prefer)
    if (delta === 0) return
    window.scrollBy({ top: delta, behavior: instant ? 'instant' : 'auto' })
  }

  return { reveal }
}
