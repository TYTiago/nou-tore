import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { provideGameSession } from '@/composables/useGameSession'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import PictureMatchPlay from './PictureMatchPlay.vue'
import PictureMatchBoard from './components/PictureMatchBoard.vue'
import {
  INSTRUCTION_FLIP,
  INSTRUCTION_MEMORIZE,
  MEMORIZE_LOCK_MS,
  MISMATCH_SHOW_MS,
} from './constants'

const PRESS_MS = PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS
/** めくったあと、裏に戻るまでの残り時間（ロックが解けるまで進めた後から数える） */
const MISMATCH_REST_MS = MISMATCH_SHOW_MS - POST_PRESS_LOCK_MS

function mountPlay(level: string | null = 'easy', questionCount = 1) {
  const paused = ref(false)
  const Host = defineComponent({
    components: { PictureMatchPlay },
    setup() {
      provideGameSession({ requestQuit: () => undefined, paused })
      return { level, questionCount }
    },
    template: '<PictureMatchPlay :level="level" :question-count="questionCount" />',
  })
  const wrapper = mount(Host)
  return { wrapper, paused, play: wrapper.getComponent(PictureMatchPlay) }
}

type Play = ReturnType<typeof mountPlay>['play']

const cards = (play: Play) => play.getComponent(PictureMatchBoard).props('cards')
const views = (play: Play) => play.getComponent(PictureMatchBoard).props('views')
const countOf = (play: Play, view: string) => views(play).filter((v) => v === view).length
const cardButtons = (play: Play) => play.findAll('button.card')

async function press(play: Play, selector: string) {
  await play.get(selector).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_MS)
}

async function start(play: Play) {
  await vi.advanceTimersByTimeAsync(MEMORIZE_LOCK_MS)
  await press(play, 'button.start')
}

const flip = (play: Play, id: number) => press(play, `[data-card="${id}"]`)

/** 絵ごとの、2 まいのカードの ID */
function pairsOf(play: Play): number[][] {
  const byItem = new Map<string, number[]>()
  for (const { id, item } of cards(play)) byItem.set(item.id, [...(byItem.get(item.id) ?? []), id])
  return [...byItem.values()]
}

/** ちがう絵の 2 まいをめくる */
async function flipMismatch(play: Play) {
  for (const [id] of pairsOf(play).slice(0, 2)) if (id !== undefined) await flip(play, id)
}

async function clearAll(play: Play) {
  for (const pair of pairsOf(play)) for (const id of pair) await flip(play, id)
}

describe('PictureMatchPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it.each([
    ['easy', 6],
    ['normal', 8],
    ['hard', 12],
    [null, 6],
  ])('レベル %s では、はじめに %i まい全部を表で見せる', (level, count) => {
    const { play } = mountPlay(level)
    expect(views(play)).toHaveLength(count)
    expect(countOf(play, 'open')).toBe(count)
    expect(cardButtons(play)).toHaveLength(0)
    expect(play.getComponent(QuestionFrame).props('instruction')).toBe(INSTRUCTION_MEMORIZE)
  })

  it('「おぼえた」は少しの間押せず、押すと全部が裏になる', async () => {
    const { play } = mountPlay()
    await press(play, 'button.start')
    expect(countOf(play, 'open')).toBe(6)
    expect(play.get('button.start').attributes('disabled')).toBeDefined()
    await start(play)
    expect(countOf(play, 'back')).toBe(6)
    expect(cardButtons(play)).toHaveLength(6)
    expect(play.find('button.start').exists()).toBe(false)
    expect(play.getComponent(QuestionFrame).props('instruction')).toBe(INSTRUCTION_FLIP)
  })

  it('ちがう絵は少し見せ、その間はほかを押せず、△ を出さずに裏へ戻す', async () => {
    const { play } = mountPlay()
    await start(play)
    await flipMismatch(play)
    expect(countOf(play, 'open')).toBe(2)
    expect(cardButtons(play)).toHaveLength(0)
    expect(play.get('[role="status"]').text()).toContain('でした')
    expect(play.findComponent(AnswerFeedback).exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(MISMATCH_REST_MS - 1)
    expect(countOf(play, 'open')).toBe(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(countOf(play, 'back')).toBe(6)
    expect(cardButtons(play)).toHaveLength(6)
    // 同じ 2 まいをもう一度めくっても読み上げられるよう、文を空に戻す
    expect(play.get('[role="status"]').text()).toBe('')
    expect(play.emitted('answer')).toBeUndefined()
  })

  it('「やめる」の確認中は裏に戻さず、閉じてから数え直す', async () => {
    const { play, paused } = mountPlay()
    await start(play)
    await flipMismatch(play)
    paused.value = true
    await vi.advanceTimersByTimeAsync(MISMATCH_SHOW_MS * 2)
    expect(countOf(play, 'open')).toBe(2)
    paused.value = false
    await vi.advanceTimersByTimeAsync(MISMATCH_SHOW_MS - 1)
    expect(countOf(play, 'open')).toBe(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(countOf(play, 'open')).toBe(0)
  })

  it('1 まい目だけのとき・同じ絵がそろったときは、時間がたっても裏に戻さない', async () => {
    const { play } = mountPlay()
    await start(play)
    const [first = -1, second = -1] = pairsOf(play)[0] ?? []
    await flip(play, first)
    await vi.advanceTimersByTimeAsync(MISMATCH_SHOW_MS * 2)
    expect(countOf(play, 'open')).toBe(1)
    await flip(play, second)
    await vi.advanceTimersByTimeAsync(MISMATCH_SHOW_MS * 2)
    expect(countOf(play, 'matched')).toBe(2)
    expect(play.get('[role="status"]').text()).toContain('そろいました')
  })

  it('全部そろうと ○ と「次へ」を出し、answer(true) は 1 回だけ。自動で次の問題へ進む', async () => {
    const { play } = mountPlay('easy', 3)
    await start(play)
    await flipMismatch(play)
    await vi.advanceTimersByTimeAsync(MISMATCH_REST_MS)
    await clearAll(play)
    expect(play.emitted('answer')).toEqual([[true]])
    expect(play.getComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(play.get('button.next').text()).toBe('次へ')
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)
    expect(play.getComponent(QuestionFrame).props('current')).toBe(2)
    expect(countOf(play, 'open')).toBe(6)
    // 次の問題でも、「おぼえた」は少しの間押せない
    expect(play.get('button.start').attributes('disabled')).toBeDefined()
    expect(play.emitted('answer')).toHaveLength(1)
  })

  it('最後の問題では finish を 1 回だけ出す（ボタンと自動が重なっても 1 回）', async () => {
    const { play } = mountPlay()
    await start(play)
    await clearAll(play)
    expect(play.get('button.next').text()).toBe('結果を見る')
    await press(play, 'button.next')
    await vi.advanceTimersByTimeAsync((AUTO_NEXT_MS + PRESS_MS) * 2)
    expect(play.emitted('finish')).toHaveLength(1)
  })

  it('自動で結果へ進んだあとにボタンを押しても、finish は 1 回だけ', async () => {
    const { play } = mountPlay()
    await start(play)
    await clearAll(play)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)
    expect(play.emitted('finish')).toHaveLength(1)
    await press(play, 'button.next')
    expect(play.emitted('finish')).toHaveLength(1)
  })

  it('「次へ」を押したあと、自動でもう 1 問進むことはなく、「おぼえた」はまた押せるようになる', async () => {
    const { play } = mountPlay('easy', 3)
    await start(play)
    await clearAll(play)
    await press(play, 'button.next')
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(play.getComponent(QuestionFrame).props('current')).toBe(2)
    expect(play.get('button.start').attributes('disabled')).toBeUndefined()
    expect(play.emitted('answer')).toHaveLength(1)
  })

  it('途中で画面が外れたら、タイマーを残さない', async () => {
    const { wrapper, play } = mountPlay()
    await start(play)
    await flipMismatch(play)
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
