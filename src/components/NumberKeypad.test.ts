import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import NumberKeypad from './NumberKeypad.vue'

function mountKeypad(modelValue: string, { maxDigits = 4, disabled = false } = {}) {
  return mount(NumberKeypad, { props: { modelValue, maxDigits, disabled } })
}

type Wrapper = ReturnType<typeof mountKeypad>

const buttons = (wrapper: Wrapper) => wrapper.findAll('button')

function button(wrapper: Wrapper, label: string) {
  const found = buttons(wrapper).find((b) => b.text() === label)
  if (!found) throw new Error(`ボタンが見つかりません（${label}）`)
  return found
}

const isDisabled = (wrapper: Wrapper, label: string) =>
  button(wrapper, label).attributes('disabled') !== undefined

/** BigButton を押し、押下表示とロックの時間を進める */
async function press(wrapper: Wrapper, label: string) {
  await button(wrapper, label).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const emittedValues = (wrapper: Wrapper) =>
  (wrapper.emitted('update:modelValue') ?? []).map(([value]) => value)

describe('NumberKeypad', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('電卓と同じ並び（7 8 9／4 5 6／1 2 3／0・1つ けす・ぜんぶ けす）', () => {
    const wrapper = mountKeypad('')
    expect(buttons(wrapper).map((b) => b.text())).toEqual([
      '7',
      '8',
      '9',
      '4',
      '5',
      '6',
      '1',
      '2',
      '3',
      '0',
      '1つ けす',
      'ぜんぶ けす',
    ])
  })

  it('数字を押すと、右に 1 けた足した数字を出す', async () => {
    const wrapper = mountKeypad('27')
    await press(wrapper, '0')
    expect(emittedValues(wrapper)).toEqual(['270'])
  })

  it('空のときの 0・けた数の上限をこえる数字は、入れずに同じ数字を出す', async () => {
    const empty = mountKeypad('')
    await press(empty, '0')
    expect(emittedValues(empty)).toEqual([''])

    const full = mountKeypad('1000')
    await press(full, '5')
    expect(emittedValues(full)).toEqual(['1000'])
  })

  it('「1つ けす」で最後の 1 けたを消し、「ぜんぶ けす」で空にする', async () => {
    const wrapper = mountKeypad('270')
    await press(wrapper, '1つ けす')
    await press(wrapper, 'ぜんぶ けす')
    expect(emittedValues(wrapper)).toEqual(['27', ''])
  })

  it('空のときは「1つ けす」「ぜんぶ けす」を押せない（数字は押せる）', () => {
    const wrapper = mountKeypad('')
    expect(isDisabled(wrapper, '1つ けす')).toBe(true)
    expect(isDisabled(wrapper, 'ぜんぶ けす')).toBe(true)
    expect(isDisabled(wrapper, '5')).toBe(false)
  })

  it('disabled のときは、すべてのボタンを押せず、何も出さない', async () => {
    const wrapper = mountKeypad('27', { disabled: true })
    expect(buttons(wrapper).every((b) => b.attributes('disabled') !== undefined)).toBe(true)
    await press(wrapper, '5')
    await press(wrapper, 'ぜんぶ けす')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('ボタンのまとまりに名前を付ける', () => {
    const wrapper = mountKeypad('')
    const group = wrapper.get('[role="group"]')
    expect(group.attributes('aria-label')).toBe('すうじの ボタン')
  })
})
