import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createInitialState } from '../logic'
import type { ItemSortQuestion, SortState } from '../types'
import ItemSortBoard from './ItemSortBoard.vue'

const QUESTION: ItemSortQuestion = {
  boxes: [
    { id: 0, target: { kind: 'item', itemId: 'screw' }, label: 'ねじ' },
    { id: 1, target: { kind: 'item', itemId: 'gear' }, label: 'はぐるま' },
  ],
  pieces: [
    { id: 0, itemId: 'gear', boxId: 1 },
    { id: 1, itemId: 'screw', boxId: 0 },
  ],
}

/** 画面の位置：箱は上（高さ 100）、品物は下（y 200〜300）。どちらも幅 200 で横に並ぶ */
const BOX_CENTER_Y = 50
const PIECE_CENTER = { x: 100, y: 250 }
const BOX_1_X = 350

/** jsdom には PointerEvent がないため、MouseEvent に pointerId を足して代用する */
function pointer(type: string, x: number, y: number): PointerEvent {
  const event = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === 'pointermove' ? 1 : 0,
    bubbles: true,
    cancelable: true,
  })
  Object.defineProperty(event, 'pointerId', { value: 1 })
  // テストで使うプロパティ（clientX/Y・button・buttons・pointerId）はそろえてある
  return event as PointerEvent
}

function mountBoard(options: { state?: SortState; disabled?: boolean } = {}) {
  return mount(ItemSortBoard, {
    props: {
      question: QUESTION,
      state: options.state ?? createInitialState(),
      disabled: options.disabled ?? false,
    },
    attachTo: document.body,
  })
}

type Wrapper = ReturnType<typeof mountBoard>

function press(wrapper: Wrapper, selector: string, x: number, y: number) {
  wrapper.get(selector).element.dispatchEvent(pointer('pointerdown', x, y))
}

const firstPiece = '[data-piece-id="0"] .piece'

describe('ItemSortBoard', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const { boxId, pieceId } = this.dataset
      if (boxId !== undefined) return new DOMRect(Number(boxId) * 250, 0, 200, 100)
      return new DOMRect(Number(pieceId ?? 0) * 250, 200, 200, 100)
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('品物のタップで tapPiece、箱のタップで tapBox を出す', () => {
    const wrapper = mountBoard()
    press(wrapper, firstPiece, PIECE_CENTER.x, PIECE_CENTER.y)
    window.dispatchEvent(pointer('pointerup', PIECE_CENTER.x, PIECE_CENTER.y))
    press(wrapper, '[data-box-id="1"]', BOX_1_X, BOX_CENTER_Y)
    window.dispatchEvent(pointer('pointerup', BOX_1_X, BOX_CENTER_Y))
    expect(wrapper.emitted('tapPiece')).toEqual([[0]])
    expect(wrapper.emitted('tapBox')).toEqual([[1]])
  })

  it('品物を箱まですべらせて離すと dropPiece を出し、離す前にその箱を太い枠で示す', async () => {
    const wrapper = mountBoard()
    press(wrapper, firstPiece, PIECE_CENTER.x, PIECE_CENTER.y)
    window.dispatchEvent(pointer('pointermove', BOX_1_X, BOX_CENTER_Y))
    await nextTick()
    expect(wrapper.get('[data-box-id="1"] .sort-box').classes()).toContain('is-highlighted')
    expect(wrapper.get('[data-box-id="0"] .sort-box').classes()).not.toContain('is-highlighted')
    expect(wrapper.find('.ghost').exists()).toBe(true)

    window.dispatchEvent(pointer('pointerup', BOX_1_X, BOX_CENTER_Y))
    await nextTick()
    expect(wrapper.emitted('dropPiece')).toEqual([[0, 1]])
    expect(wrapper.emitted('tapPiece')).toBeUndefined()
    expect(wrapper.find('.ghost').exists()).toBe(false)
  })

  it('箱の外・元の場所の上で離したときは、何も出さない', () => {
    const wrapper = mountBoard()
    for (const end of [
      { x: PIECE_CENTER.x + 300, y: 400 },
      { x: PIECE_CENTER.x + 40, y: 205 },
    ]) {
      press(wrapper, firstPiece, PIECE_CENTER.x, PIECE_CENTER.y)
      window.dispatchEvent(pointer('pointermove', end.x, end.y))
      window.dispatchEvent(pointer('pointerup', end.x, end.y))
    }
    expect(wrapper.emitted()).not.toHaveProperty('dropPiece')
    expect(wrapper.emitted()).not.toHaveProperty('tapPiece')
  })

  it('品物の中心が箱より上でも、指が箱の上なら dropPiece を出す', () => {
    const wrapper = mountBoard()
    press(wrapper, firstPiece, PIECE_CENTER.x, PIECE_CENTER.y)
    window.dispatchEvent(pointer('pointermove', BOX_1_X, 5))
    window.dispatchEvent(pointer('pointerup', BOX_1_X, 5))
    expect(wrapper.emitted('dropPiece')).toEqual([[0, 1]])
  })

  it('品物を選んでいる間だけ、すべての箱に押せる合図を出す', async () => {
    const wrapper = mountBoard()
    const awaitingCount = () => wrapper.findAll('.sort-box.is-awaiting').length
    expect(awaitingCount()).toBe(0)
    await wrapper.setProps({ state: { placed: [], selected: 0 } })
    expect(awaitingCount()).toBe(QUESTION.boxes.length)
    await wrapper.setProps({ disabled: true })
    expect(awaitingCount()).toBe(0)
  })

  it('箱に入った品物は元の場所から消え、箱の中に出る', () => {
    const wrapper = mountBoard({ state: { placed: [0], selected: null } })
    expect(wrapper.find(firstPiece).exists()).toBe(false)
    expect(wrapper.findAll('[data-piece-id]')).toHaveLength(2)
    expect(wrapper.findAll('[data-box-id="1"] .content-icon')).toHaveLength(1)
  })

  it('操作できないときは、タップもドラッグも受け付けない', () => {
    const wrapper = mountBoard({ disabled: true })
    press(wrapper, firstPiece, PIECE_CENTER.x, PIECE_CENTER.y)
    window.dispatchEvent(pointer('pointermove', BOX_1_X, BOX_CENTER_Y))
    window.dispatchEvent(pointer('pointerup', BOX_1_X, BOX_CENTER_Y))
    press(wrapper, '[data-box-id="1"]', BOX_1_X, BOX_CENTER_Y)
    window.dispatchEvent(pointer('pointerup', BOX_1_X, BOX_CENTER_Y))
    for (const name of ['tapPiece', 'tapBox', 'dropPiece']) {
      expect(wrapper.emitted()).not.toHaveProperty(name)
    }
  })
})
