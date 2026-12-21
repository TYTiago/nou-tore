import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import type { Point } from '@/utils/pointer'
import { DRAG_LIFT_PX, DRAG_THRESHOLD_PX, TAP_DEBOUNCE_MS, usePointerDrag } from './usePointerDrag'

/** jsdom には PointerEvent がないため、MouseEvent に pointerId と isPrimary を足して代用する */
function pointer(
  type: string,
  x: number,
  y: number,
  init: { pointerId?: number; isPrimary?: boolean; button?: number; buttons?: number } = {},
): PointerEvent {
  const event = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    button: init.button ?? 0,
    // 押している間の move は buttons = 1
    buttons: init.buttons ?? (type === 'pointermove' ? 1 : 0),
    cancelable: true,
  })
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 })
  Object.defineProperty(event, 'isPrimary', { value: init.isPrimary ?? true })
  // テストで使うプロパティ（clientX/Y・button・buttons・pointerId・isPrimary）はそろえてある
  return event as PointerEvent
}

const move = (x: number, y: number, pointerId = 1, buttons = 1) =>
  window.dispatchEvent(pointer('pointermove', x, y, { pointerId, buttons }))
const up = (x: number, y: number, pointerId = 1) =>
  window.dispatchEvent(pointer('pointerup', x, y, { pointerId }))
const cancel = (pointerId = 1) =>
  window.dispatchEvent(pointer('pointercancel', 0, 0, { pointerId }))

let scope: EffectScope

function setup<T>(itemKey?: (item: T) => unknown, threshold?: number, lift?: number) {
  const onTap = vi.fn<(item: T) => void>()
  const onDrop = vi.fn<(item: T, point: Point) => void>()
  scope = effectScope()
  const drag = scope.run(() => usePointerDrag<T>({ onTap, onDrop, itemKey, threshold, lift }))
  if (!drag) throw new Error('usePointerDrag を作れませんでした')
  const down = (
    item: T,
    x: number,
    y: number,
    init: { pointerId?: number; isPrimary?: boolean; button?: number; draggable?: boolean } = {},
  ) =>
    drag
      .handlers(item, { draggable: init.draggable ?? true })
      .onPointerdown(pointer('pointerdown', x, y, init))
  return { drag, onTap, onDrop, down }
}

describe('usePointerDrag', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    scope.stop()
    vi.useRealTimers()
  })

  it('動かさずに離すとタップ', () => {
    const { onTap, onDrop, down } = setup<string>()
    down('a', 100, 100)
    up(100, 100)
    expect(onTap).toHaveBeenCalledWith('a')
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('しきい値以下の移動（手の震え）はタップ', () => {
    const { drag, onTap, onDrop, down } = setup<string>()
    down('a', 100, 100)
    move(110, 110) // 約 14px
    expect(drag.dragging.value).toBeNull()
    up(110, 110)
    expect(onTap).toHaveBeenCalledWith('a')
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('しきい値を超えるとドラッグになり、離すと持ち上げた位置で onDrop', () => {
    const { drag, onTap, onDrop, down } = setup<string>()
    down('a', 100, 100)
    move(100 + DRAG_THRESHOLD_PX + 1, 100)
    expect(drag.dragging.value).toEqual({
      item: 'a',
      point: { x: 100 + DRAG_THRESHOLD_PX + 1, y: 100 - DRAG_LIFT_PX },
      origin: { x: 100, y: 100 },
    })
    move(160, 120)
    up(160, 120)
    expect(onDrop).toHaveBeenCalledWith('a', { x: 160, y: 120 - DRAG_LIFT_PX })
    expect(onTap).not.toHaveBeenCalled()
    expect(drag.dragging.value).toBeNull()
  })

  it('指を置いている間は pressing にその要素が入り、離すと null に戻る', () => {
    const { drag, down } = setup<string>()
    expect(drag.pressing.value).toBeNull()
    down('a', 100, 100)
    expect(drag.pressing.value).toBe('a')
    move(105, 100) // しきい値以下でも、掴んでいる
    expect(drag.pressing.value).toBe('a')
    move(200, 100)
    expect(drag.pressing.value).toBe('a')
    up(200, 100)
    expect(drag.pressing.value).toBeNull()
    down('b', 100, 100)
    cancel()
    expect(drag.pressing.value).toBeNull()
  })

  it('lift: 0 なら、ドラッグ中・離したときの位置は指の位置そのまま', () => {
    const { drag, onDrop, down } = setup<string>(undefined, undefined, 0)
    down('a', 100, 100)
    move(140, 130)
    expect(drag.dragging.value).toEqual({
      item: 'a',
      point: { x: 140, y: 130 },
      origin: { x: 100, y: 100 },
    })
    up(150, 135)
    expect(onDrop).toHaveBeenCalledWith('a', { x: 150, y: 135 })
  })

  it('ドラッグできない要素は、大きく動かすとタップにもドラッグにもならない', () => {
    const { drag, onTap, onDrop, down } = setup<string>()
    down('slot', 100, 100, { draggable: false })
    move(200, 100)
    expect(drag.dragging.value).toBeNull()
    up(200, 100)
    expect(onTap).not.toHaveBeenCalled()
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('同じ要素への続けてのタップは、一定時間無視する', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100)
    up(100, 100)
    down('a', 100, 100)
    up(100, 100)
    expect(onTap).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(TAP_DEBOUNCE_MS - 1)
    down('a', 100, 100)
    up(100, 100)
    expect(onTap).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(TAP_DEBOUNCE_MS)
    down('a', 100, 100)
    up(100, 100)
    expect(onTap).toHaveBeenCalledTimes(2)
  })

  it('要素が違っても、同じ場所の続けてのタップは無視する（マスに入ったカードへの二度押しなど）', () => {
    const { onTap, down } = setup<string>()
    down('slot-0', 100, 100, { draggable: false })
    up(100, 100)
    // 1 回目のタップでマスにカードが入り、同じ場所の 2 回目はカードが受け取る
    down('card-3', 105, 104)
    up(105, 104)
    expect(onTap.mock.calls).toEqual([['slot-0']])
  })

  it('別の要素なら、続けてタップできる', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100)
    up(100, 100)
    down('b', 200, 100)
    up(200, 100)
    expect(onTap.mock.calls).toEqual([['a'], ['b']])
  })

  it('itemKey を指定すると、作り直したオブジェクトでも同じ要素として扱う', () => {
    const { onTap, down } = setup<{ id: number }>((item) => item.id)
    down({ id: 1 }, 100, 100)
    up(100, 100)
    down({ id: 1 }, 100, 100)
    up(100, 100)
    expect(onTap).toHaveBeenCalledTimes(1)
  })

  it('主ボタン以外（マウスの右クリックなど）は無視する', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100, { button: 2 })
    up(100, 100)
    expect(onTap).not.toHaveBeenCalled()
  })

  it('手のひらなどが先に触れていても（isPrimary でない指でも）、操作中でなければ受け付ける', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100, { pointerId: 2, isPrimary: false })
    up(100, 100, 2)
    expect(onTap).toHaveBeenCalledWith('a')
  })

  it('しきい値は threshold で変えられる', () => {
    const { drag, down } = setup<string>(undefined, 40)
    down('a', 100, 100)
    move(130, 100)
    expect(drag.dragging.value).toBeNull()
    move(141, 100)
    expect(drag.dragging.value?.item).toBe('a')
  })

  it('操作中に別の要素を押しても、最初の操作だけが続く', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100)
    down('b', 200, 100)
    up(100, 100)
    expect(onTap.mock.calls).toEqual([['a']])
  })

  it('別の指（pointerId）の動き・離しは無視する', () => {
    const { drag, onTap, down } = setup<string>()
    down('a', 100, 100, { pointerId: 1 })
    move(300, 300, 2)
    expect(drag.dragging.value).toBeNull()
    up(300, 300, 2)
    expect(onTap).not.toHaveBeenCalled()
    up(100, 100, 1)
    expect(onTap).toHaveBeenCalledWith('a')
  })

  it('pointercancel で操作をやめる（その後に離しても何も起きない）', () => {
    const { drag, onTap, onDrop, down } = setup<string>()
    down('a', 100, 100)
    move(200, 100)
    cancel()
    expect(drag.dragging.value).toBeNull()
    up(200, 100)
    expect(onTap).not.toHaveBeenCalled()
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('pointercancel の後は、新しい操作を始められる', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100)
    cancel()
    down('b', 200, 100)
    up(200, 100)
    expect(onTap.mock.calls).toEqual([['b']])
  })

  it('ボタンを押していない動き（離した合図を受け取れなかった）が来たら、操作を終える', () => {
    const { drag, onTap, onDrop, down } = setup<string>()
    down('a', 100, 100)
    move(200, 100)
    expect(drag.dragging.value).not.toBeNull()
    move(210, 100, 1, 0)
    expect(drag.dragging.value).toBeNull()
    up(210, 100)
    expect(onTap).not.toHaveBeenCalled()
    expect(onDrop).not.toHaveBeenCalled()
    // 次の操作は普通にできる
    down('b', 300, 100)
    up(300, 100)
    expect(onTap).toHaveBeenCalledWith('b')
  })

  it('スコープが終わると（画面を離れると）反応しない', () => {
    const { onTap, down } = setup<string>()
    down('a', 100, 100)
    scope.stop()
    up(100, 100)
    expect(onTap).not.toHaveBeenCalled()
  })

  describe('画面の幅が変わったとき（端末の向きを変えたとき）', () => {
    const originalWidth = window.innerWidth
    const resizeTo = (width: number, height = window.innerHeight) => {
      Object.defineProperty(window, 'innerWidth', { value: width, configurable: true })
      Object.defineProperty(window, 'innerHeight', { value: height, configurable: true })
      window.dispatchEvent(new Event('resize'))
    }
    afterEach(() => {
      Object.defineProperty(window, 'innerWidth', { value: originalWidth, configurable: true })
    })

    it('ドラッグ中に幅が変わると取り消され、離しても onDrop・onTap は呼ばれない', () => {
      const { drag, onTap, onDrop, down } = setup<string>()
      down('a', 100, 100)
      move(200, 200)
      expect(drag.dragging.value).not.toBeNull()
      resizeTo(originalWidth + 300)
      expect(drag.dragging.value).toBeNull()
      expect(drag.pressing.value).toBeNull()
      up(200, 200)
      expect(onDrop).not.toHaveBeenCalled()
      expect(onTap).not.toHaveBeenCalled()
    })

    it('高さだけが変わっても（アドレスバーの出入り）取り消さない', () => {
      const { drag, onDrop, down } = setup<string>()
      down('a', 100, 100)
      move(200, 200)
      resizeTo(originalWidth, window.innerHeight - 56)
      expect(drag.dragging.value).not.toBeNull()
      up(200, 200)
      expect(onDrop).toHaveBeenCalledTimes(1)
    })
  })

  it('cancel() で取り消すと、onDrop・onTap は呼ばれず、状態が空になる', () => {
    const { drag, onTap, onDrop, down } = setup<string>()
    down('a', 100, 100)
    move(200, 200)
    drag.cancel()
    expect(drag.dragging.value).toBeNull()
    expect(drag.pressing.value).toBeNull()
    up(200, 200)
    expect(onDrop).not.toHaveBeenCalled()
    expect(onTap).not.toHaveBeenCalled()
  })
})
