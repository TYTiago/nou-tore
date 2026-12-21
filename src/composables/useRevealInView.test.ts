import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, useTemplateRef } from 'vue'
import { mount } from '@vue/test-utils'
import { REVEAL_MARGIN_PX } from '@/utils/scroll'
import { useRevealInView } from './useRevealInView'

/** 要素の位置（getBoundingClientRect）を決める */
function placeAt(element: Element, top: number, bottom: number): void {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, y: top, width: 100, height: bottom - top }),
  )
}

/** v-if で出る行（shown）と、v-if／v-else で入れかわる行（decided）を持つ部品 */
const Host = defineComponent({
  setup(_, { expose }) {
    const shown = ref(false)
    const decided = ref(false)
    const row = useTemplateRef<HTMLElement>('row')
    const { reveal } = useRevealInView()
    expose({ shown, decided, row, reveal })
    return () =>
      h('div', [
        shown.value ? h('p', { ref: 'row', class: 'shown' }) : null,
        decided.value
          ? h('div', { ref: 'row', class: 'after' })
          : h('div', { ref: 'row', class: 'before' }),
      ])
  },
})

describe('useRevealInView', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function setup() {
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(600)
    const wrapper = mount(Host, { attachTo: document.body })
    // expose した値（テストのための読み出し。部品の外からは使わない）
    const vm = wrapper.vm as unknown as {
      shown: boolean
      decided: boolean
      reveal: ReturnType<typeof useRevealInView>['reveal']
    }
    return { wrapper, vm, scrollBy }
  }

  it('DOM の更新のあとに要素を取り出す（v-if／v-else で入れかわった新しい要素を使う）', async () => {
    const { wrapper, vm, scrollBy } = setup()
    // 入れかわる前の行は画面の中、入れかわったあとの行は画面の下にはみ出す位置にあるとする
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.classList.contains('after')
        ? DOMRect.fromRect({ x: 0, y: 700, width: 100, height: 80 })
        : DOMRect.fromRect({ x: 0, y: 100, width: 100, height: 80 })
    })
    vm.decided = true
    // 更新の前に reveal を呼んでも、getTargets は DOM の更新のあとに評価される
    await vm.reveal(() => [wrapper.element.querySelector('.after, .before')])
    expect(scrollBy).toHaveBeenCalledWith({ top: 780 - (600 - REVEAL_MARGIN_PX), behavior: 'auto' })
    wrapper.unmount()
  })

  it('全部見えているとき・要素がないときはスクロールしない', async () => {
    const { wrapper, vm, scrollBy } = setup()
    placeAt(wrapper.find('.before').element, 100, 200)
    await vm.reveal(() => [wrapper.find('.before').element])
    await vm.reveal(() => [null, undefined])
    expect(scrollBy).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('instant のときは動かさずに移動する', async () => {
    const { wrapper, vm, scrollBy } = setup()
    placeAt(wrapper.find('.before').element, -100, 0)
    await vm.reveal(() => [wrapper.find('.before').element], { instant: true })
    expect(scrollBy).toHaveBeenCalledWith({ top: -100 - REVEAL_MARGIN_PX, behavior: 'instant' })
    wrapper.unmount()
  })
})
