import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import MazePlay from './MazePlay.vue'
import MazeBoard from './components/MazeBoard.vue'
import { cellCenter, findPath } from './logic'
import type { Cell, Maze, MazePosition } from './types'

function mountPlay(questionCount: number, level: string | null = 'easy') {
  return mount(MazePlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const boardOf = (wrapper: Wrapper) => wrapper.findComponent(MazeBoard)
const mazeOf = (wrapper: Wrapper): Maze => boardOf(wrapper).props('maze')
const positionOf = (wrapper: Wrapper): MazePosition => boardOf(wrapper).props('position')
const solutionOf = (wrapper: Wrapper): Cell[] => {
  const maze = mazeOf(wrapper)
  return findPath(maze, maze.start, maze.goal)
}

/** 盤面からの操作（タップ・なぞる）を、MazeBoard のイベントとして送る */
async function tapCell(wrapper: Wrapper, cell: Cell) {
  boardOf(wrapper).vm.$emit('tapCell', cell)
  await nextTick()
}

async function dragTo(wrapper: Wrapper, target: MazePosition) {
  boardOf(wrapper).vm.$emit('dragTo', target)
  await nextTick()
}

async function release(wrapper: Wrapper) {
  boardOf(wrapper).vm.$emit('release')
  await nextTick()
}

/** 正しい道を、マスの中心を順になぞってゴールまで進める */
async function dragToGoal(wrapper: Wrapper) {
  for (const cell of solutionOf(wrapper).slice(1)) await dragTo(wrapper, cellCenter(cell))
  await release(wrapper)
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

describe('MazePlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('指示文にくだものの名前が入る', () => {
    const wrapper = mountPlay(1)
    const fruit = boardOf(wrapper).props('fruit')
    expect(wrapper.text()).toContain(`${fruit.name}を おみせまで とどけてください`)
  })

  it('隣の通路をタップすると 1 マス進み、壁の向こう・離れたマスでは動かない', async () => {
    const wrapper = mountPlay(1)
    const [start, second, third] = solutionOf(wrapper)
    if (!start || !second || !third) throw new Error('道が短すぎます')
    await tapCell(wrapper, third) // 離れたマス
    expect(positionOf(wrapper)).toEqual(cellCenter(start))
    await tapCell(wrapper, second)
    expect(positionOf(wrapper)).toEqual(cellCenter(second))
  })

  it('なぞると通路に沿って動き、離すと近いほうのマスに合わせる', async () => {
    const wrapper = mountPlay(1)
    const [start, second] = solutionOf(wrapper)
    if (!start || !second) throw new Error('道が短すぎます')
    const partway = {
      x: start.col + (second.col - start.col) * 0.3,
      y: start.row + (second.row - start.row) * 0.3,
    }
    await dragTo(wrapper, partway)
    expect(positionOf(wrapper)).toEqual(partway)
    await release(wrapper)
    expect(positionOf(wrapper)).toEqual(cellCenter(start))
  })

  it('ゴールすると○を出し、answer(true) を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    await dragToGoal(wrapper)
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(boardOf(wrapper).props('reached')).toBe(true)
    expect(boardOf(wrapper).props('disabled')).toBe(true)
    expect(wrapper.emitted('answer')).toEqual([[true]])

    // ゴール後になぞり続けても、タップしても増えない
    await dragTo(wrapper, cellCenter(mazeOf(wrapper).start))
    await tapCell(wrapper, mazeOf(wrapper).start)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('ゴールの少し手前で指を離しても、ゴールのマスに合わせてゴールになる', async () => {
    const wrapper = mountPlay(1)
    const path = solutionOf(wrapper)
    const goal = path.at(-1)
    const before = path.at(-2)
    if (!goal || !before) throw new Error('道が短すぎます')
    for (const cell of path.slice(1, -1)) await dragTo(wrapper, cellCenter(cell))
    // ゴールの中心から 0.4 マス手前（GOAL_REACH の外）
    await dragTo(wrapper, {
      x: goal.col + (before.col - goal.col) * 0.4,
      y: goal.row + (before.row - goal.row) * 0.4,
    })
    expect(wrapper.emitted('answer')).toBeUndefined()
    await release(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
  })

  it('ボタンの押下表示中は、くだものを動かせない', async () => {
    const wrapper = mountPlay(1)
    const [start, second, third] = solutionOf(wrapper)
    if (!start || !second || !third) throw new Error('道が短すぎます')
    await tapCell(wrapper, second)
    await findButton(wrapper, 'はじめから').trigger('click') // 押下表示中（まだ処理されていない）
    await tapCell(wrapper, third)
    await dragTo(wrapper, cellCenter(third))
    expect(positionOf(wrapper)).toEqual(cellCenter(second))
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(positionOf(wrapper)).toEqual(cellCenter(start))
  })

  it('タップだけでもゴールできる', async () => {
    const wrapper = mountPlay(1)
    for (const cell of solutionOf(wrapper).slice(1)) await tapCell(wrapper, cell)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('「はじめから」はスタートでは押せず、動かしたあとに押すとスタートに戻る', async () => {
    const wrapper = mountPlay(1)
    expect(findButton(wrapper, 'はじめから').attributes('disabled')).toBeDefined()
    const [start, second] = solutionOf(wrapper)
    if (!start || !second) throw new Error('道が短すぎます')
    await tapCell(wrapper, second)
    expect(findButton(wrapper, 'はじめから').attributes('disabled')).toBeUndefined()
    await press(wrapper, 'はじめから')
    expect(positionOf(wrapper)).toEqual(cellCenter(start))
    expect(wrapper.emitted('answer')).toBeUndefined()
  })

  it('「次へ」で次の問題のスタートに戻る。最後は finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    const firstMaze = mazeOf(wrapper)
    await dragToGoal(wrapper)
    await press(wrapper, '次へ')

    expect(mazeOf(wrapper)).not.toBe(firstMaze)
    expect(positionOf(wrapper)).toEqual(cellCenter(mazeOf(wrapper).start))
    expect(boardOf(wrapper).props('reached')).toBe(false)
    expect(wrapper.emitted('finish')).toBeUndefined()

    await dragToGoal(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true], [true]])
    await press(wrapper, '結果を見る')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('ゴールすると、「次へ」を押さなくても次の問題へ進み、最後は finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    await dragToGoal(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    expect(wrapper.text()).toContain('2問目')
    expect(positionOf(wrapper)).toEqual({
      x: mazeOf(wrapper).start.col,
      y: mazeOf(wrapper).start.row,
    })

    // 自動で進んだ直後のロックが終わるのを待つ
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_LOCK_MS)
    await dragToGoal(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(wrapper.emitted('answer')).toEqual([[true], [true]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('ふつうのめいろは横 6 × 縦 4', () => {
    const wrapper = mountPlay(1, 'normal')
    expect(mazeOf(wrapper).cols).toBe(6)
    expect(mazeOf(wrapper).rows).toBe(4)
  })

  it('むずかしいのめいろは横 8 × 縦 4', () => {
    const wrapper = mountPlay(1, 'hard')
    expect(mazeOf(wrapper).cols).toBe(8)
    expect(mazeOf(wrapper).rows).toBe(4)
  })
})
