import { describe, expect, it } from 'vitest'
import {
  REVEAL_MARGIN_PX,
  SCROLL_END_THRESHOLD_PX,
  hasMoreBelow,
  revealScrollDelta,
  unionRange,
} from './scroll'

describe('hasMoreBelow', () => {
  it('下の端までの残りが threshold より大きいときだけ true', () => {
    expect(hasMoreBelow({ scrollTop: 0, viewportHeight: 600, scrollHeight: 1000 })).toBe(true)
    expect(
      hasMoreBelow({
        scrollTop: 400 - SCROLL_END_THRESHOLD_PX - 1,
        viewportHeight: 600,
        scrollHeight: 1000,
      }),
    ).toBe(true)
  })

  it('残りがちょうど threshold のときは false', () => {
    expect(
      hasMoreBelow({
        scrollTop: 400 - SCROLL_END_THRESHOLD_PX,
        viewportHeight: 600,
        scrollHeight: 1000,
      }),
    ).toBe(false)
  })

  it('下の端までスクロールしたときは false', () => {
    expect(hasMoreBelow({ scrollTop: 400, viewportHeight: 600, scrollHeight: 1000 })).toBe(false)
  })

  it('内容が画面より短いときは false', () => {
    expect(hasMoreBelow({ scrollTop: 0, viewportHeight: 600, scrollHeight: 600 })).toBe(false)
    expect(hasMoreBelow({ scrollTop: 0, viewportHeight: 600, scrollHeight: 400 })).toBe(false)
  })

  it('threshold を指定できる', () => {
    const metrics = { scrollTop: 0, viewportHeight: 600, scrollHeight: 620 }
    expect(hasMoreBelow(metrics, 10)).toBe(true)
    expect(hasMoreBelow(metrics, 20)).toBe(false)
  })
})

describe('unionRange', () => {
  it('空なら null', () => {
    expect(unionRange([])).toBeNull()
  })

  it('1 つならそのまま', () => {
    expect(unionRange([{ top: 10, bottom: 50 }])).toEqual({ top: 10, bottom: 50 })
  })

  it('複数なら、いちばん上の top からいちばん下の bottom まで', () => {
    expect(
      unionRange([
        { top: 300, bottom: 400 },
        { top: 100, bottom: 150 },
        { top: 200, bottom: 500 },
      ]),
    ).toEqual({ top: 100, bottom: 500 })
  })
})

describe('revealScrollDelta', () => {
  const VIEWPORT = 600

  it('全部見えているときは 0', () => {
    expect(revealScrollDelta({ top: 100, bottom: 300 }, VIEWPORT)).toBe(0)
  })

  it('margin の境目ちょうどなら 0', () => {
    expect(
      revealScrollDelta({ top: REVEAL_MARGIN_PX, bottom: VIEWPORT - REVEAL_MARGIN_PX }, VIEWPORT),
    ).toBe(0)
  })

  it('下にはみ出すときは、下の端が画面の下から margin の位置に来るだけ下へスクロールする', () => {
    const target = { top: 500, bottom: 700 }
    const delta = revealScrollDelta(target, VIEWPORT)
    expect(delta).toBeGreaterThan(0)
    expect(target.bottom - delta).toBe(VIEWPORT - REVEAL_MARGIN_PX)
  })

  it('上にはみ出すときは、上の端が margin の位置に来るだけ上へスクロールする', () => {
    const target = { top: -120, bottom: 80 }
    const delta = revealScrollDelta(target, VIEWPORT)
    expect(delta).toBeLessThan(0)
    expect(target.top - delta).toBe(REVEAL_MARGIN_PX)
  })

  it('画面より高いときは、上の端をそろえる', () => {
    const target = { top: 300, bottom: 1000 }
    expect(revealScrollDelta(target, VIEWPORT)).toBe(300 - REVEAL_MARGIN_PX)
  })

  it('margin を含めると画面より高いときも、上の端をそろえる', () => {
    const target = { top: 50, bottom: 50 + VIEWPORT - REVEAL_MARGIN_PX }
    expect(revealScrollDelta(target, VIEWPORT)).toBe(50 - REVEAL_MARGIN_PX)
  })

  it('画面より高いとき、prefer: bottom なら下の端をそろえる', () => {
    const target = { top: 300, bottom: 1000 }
    const delta = revealScrollDelta(target, VIEWPORT, REVEAL_MARGIN_PX, 'bottom')
    expect(target.bottom - delta).toBe(VIEWPORT - REVEAL_MARGIN_PX)
  })

  it('画面に入るときは、prefer によらず同じ量', () => {
    const target = { top: 500, bottom: 700 }
    expect(revealScrollDelta(target, VIEWPORT, REVEAL_MARGIN_PX, 'bottom')).toBe(
      revealScrollDelta(target, VIEWPORT, REVEAL_MARGIN_PX, 'top'),
    )
  })

  it('margin を指定できる', () => {
    expect(revealScrollDelta({ top: 10, bottom: 100 }, VIEWPORT, 0)).toBe(0)
    expect(revealScrollDelta({ top: 10, bottom: 100 }, VIEWPORT, 20)).toBe(-10)
  })
})
