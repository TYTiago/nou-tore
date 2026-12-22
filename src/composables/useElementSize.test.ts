import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import { useElementSize } from './useElementSize'

function createElement(width: number, height: number) {
  const element = document.createElement('div')
  const size = { width, height }
  Object.defineProperty(element, 'clientWidth', { get: () => size.width })
  Object.defineProperty(element, 'clientHeight', { get: () => size.height })
  return { element, size }
}

describe('useElementSize', () => {
  let notify: () => void = () => undefined
  const observe = vi.fn<(element: Element) => void>()
  const disconnect = vi.fn<() => void>()

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe
        disconnect = disconnect
        constructor(callback: () => void) {
          notify = callback
        }
      },
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('要素が出るまでは 0、出たら大きさを返し、変わるたびに更新する', async () => {
    const target = shallowRef<HTMLElement | null>(null)
    const scope = effectScope()
    const size = scope.run(() => useElementSize(target))
    expect(size?.value).toEqual({ width: 0, height: 0 })

    const { element, size: actual } = createElement(300, 200)
    target.value = element
    await nextTick()
    expect(observe).toHaveBeenCalledWith(element)
    expect(size?.value).toEqual({ width: 300, height: 200 })

    actual.width = 500
    notify()
    expect(size?.value).toEqual({ width: 500, height: 200 })
    scope.stop()
  })

  it('使い終わったら監視をやめる', () => {
    const scope = effectScope()
    scope.run(() => useElementSize(shallowRef(createElement(1, 1).element)))
    disconnect.mockClear()
    scope.stop()
    expect(disconnect).toHaveBeenCalledTimes(1)
  })
})
