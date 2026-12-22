import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import DotCopyPlay from './DotCopyPlay.vue'
import DotCopyBoards from './components/DotCopyBoards.vue'
import { CLEAR_LABEL, FRAME_INSTRUCTION, UNDO_LABEL } from './constants'
import { generateQuestions, normalizeSegment } from './logic'
import type { Dot, DotCopyQuestion, Segment } from './types'

// 問題を固定するために、generateQuestions だけ差し替えられるようにする（ふだんは本物を使う）
vi.mock('./logic', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./logic')>()
  return {
    ...actual,
    generateQuestions: vi.fn<typeof actual.generateQuestions>(actual.generateQuestions),
  }
})

const dot = (col: number, row: number): Dot => ({ col, row })
/** お手本：(0,0)─(1,0)─(1,1) の L の形 */
const MODEL: readonly Segment[] = [
  normalizeSegment(dot(0, 0), dot(1, 0)),
  normalizeSegment(dot(1, 0), dot(1, 1)),
]
const QUESTION: DotCopyQuestion = { size: 3, model: MODEL }

function mountPlay(questionCount: number) {
  vi.mocked(generateQuestions).mockReturnValueOnce(
    Array.from({ length: questionCount }, () => QUESTION),
  )
  return mount(DotCopyPlay, { props: { level: 'easy', questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const boardsOf = (wrapper: Wrapper) => wrapper.findComponent(DotCopyBoards)

/** 盤からの操作を、DotCopyBoards のイベントとして送る */
async function tap(wrapper: Wrapper, target: Dot) {
  boardsOf(wrapper).vm.$emit('tapDot', target)
  await nextTick()
}

async function draw(wrapper: Wrapper, segments: readonly Segment[]) {
  boardsOf(wrapper).vm.$emit('draw', segments)
  await nextTick()
}

/** お手本どおりにタップで線を引く */
async function tapModel(wrapper: Wrapper) {
  await tap(wrapper, dot(0, 0))
  await tap(wrapper, dot(1, 0))
  await tap(wrapper, dot(1, 1))
}

function findButton(wrapper: Wrapper, text: string) {
  const button = wrapper.findAll('button').find((b) => b.text().includes(text))
  if (!button) throw new Error(`ボタンが見つかりません：${text}`)
  return button
}

/** BigButton を押し、押下表示とロックの時間を進める */
async function press(wrapper: Wrapper, text: string) {
  await findButton(wrapper, text).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

describe('DotCopyPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('指示文を出し、線がないときは「1つ もどす」「ぜんぶ けす」を押せない', () => {
    const wrapper = mountPlay(1)
    expect(wrapper.text()).toContain(FRAME_INSTRUCTION)
    expect(findButton(wrapper, UNDO_LABEL).attributes('disabled')).toBeDefined()
    expect(findButton(wrapper, CLEAR_LABEL).attributes('disabled')).toBeDefined()
  })

  it('タップで点を選び、となりの点をタップすると線を引いて、その点を選んだままにする', async () => {
    const wrapper = mountPlay(1)
    await tap(wrapper, dot(0, 0))
    expect(boardsOf(wrapper).props('selected')).toEqual(dot(0, 0))
    await tap(wrapper, dot(1, 0))
    expect(boardsOf(wrapper).props('lines')).toEqual([MODEL[0]])
    expect(boardsOf(wrapper).props('selected')).toEqual(dot(1, 0))
    expect(findButton(wrapper, UNDO_LABEL).attributes('disabled')).toBeUndefined()
  })

  it('お手本と同じになると○と「次へ」を出し、answer(true) を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    await tapModel(wrapper)
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(findButton(wrapper, '次へ').exists()).toBe(true)
    expect(boardsOf(wrapper).props('done')).toBe(true)
    expect(boardsOf(wrapper).props('disabled')).toBe(true)
    expect(wrapper.emitted('answer')).toEqual([[true]])

    // できたあとに操作しても増えない
    await draw(wrapper, [normalizeSegment(dot(1, 1), dot(2, 2))])
    await tap(wrapper, dot(2, 2))
    expect(boardsOf(wrapper).props('lines')).toHaveLength(2)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('余分な線があるうちはできず、「1つ もどす」で消すとできる', async () => {
    const wrapper = mountPlay(1)
    await draw(wrapper, [...MODEL, normalizeSegment(dot(1, 1), dot(2, 2))])
    expect(wrapper.findComponent(AnswerFeedback).exists()).toBe(false)
    expect(wrapper.emitted('answer')).toBeUndefined()

    await press(wrapper, UNDO_LABEL)
    expect(boardsOf(wrapper).props('lines')).toEqual(MODEL)
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('同じ線を重ねて引いても 1 本のまま', async () => {
    const wrapper = mountPlay(1)
    await draw(wrapper, MODEL.slice(0, 1))
    // 向きを逆にした同じ線
    await draw(wrapper, [normalizeSegment(dot(1, 0), dot(0, 0))])
    expect(boardsOf(wrapper).props('lines')).toHaveLength(1)
  })

  it('「ぜんぶ けす」で線をすべて消し、選んだ点もやめる', async () => {
    const wrapper = mountPlay(1)
    await draw(wrapper, [normalizeSegment(dot(0, 0), dot(0, 1))])
    await tap(wrapper, dot(2, 2))
    await press(wrapper, CLEAR_LABEL)
    expect(boardsOf(wrapper).props('lines')).toEqual([])
    expect(boardsOf(wrapper).props('selected')).toBeNull()
    expect(findButton(wrapper, CLEAR_LABEL).attributes('disabled')).toBeDefined()
  })

  it('「次へ」で次の問題を白紙から始め、最後は「結果を見る」で finish を出す', async () => {
    const wrapper = mountPlay(2)
    await tapModel(wrapper)
    await press(wrapper, '次へ')
    expect(wrapper.text()).toContain('2問目')
    expect(boardsOf(wrapper).props('lines')).toEqual([])
    expect(boardsOf(wrapper).props('done')).toBe(false)

    await tapModel(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true], [true]])
    await press(wrapper, '結果を見る')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
