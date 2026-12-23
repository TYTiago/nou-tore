import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import {
  DROP_MARGIN_PX,
  FIRST_TILT,
  LEVEL_RATIOS,
  MAX_ITEM_USES,
  MAX_QUESTION_COUNT,
  MAX_SAME_SIDE_IN_A_ROW,
  createEmptyState,
  generateQuestions,
  generateRun,
  isComplete,
  isCorrect,
  listPairs,
  placeItem,
  resolvePan,
  returnToTray,
  tiltOf,
  toBalanceLevel,
  toggleSelect,
} from './logic'
import type { BalanceItem, BalanceLevelId, BalanceQuestion, PanPlace } from './types'

const LEVELS: readonly BalanceLevelId[] = ['easy', 'normal', 'hard']
const COUNTS = [5, 10, 15]
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)

const elephant: BalanceItem = { id: 'elephant', name: 'ぞう', emoji: '🐘', weight: 5_000_000 }
const cat: BalanceItem = { id: 'cat', name: 'ねこ', emoji: '🐈', weight: 4_000 }
const question: BalanceQuestion = { heavier: elephant, lighter: cat, tray: [cat, elephant] }
const empty = createEmptyState()

const idsOf = (q: BalanceQuestion) => [q.heavier.id, q.lighter.id]

/** 問題の並びが守っていない条件を挙げる（すべて守っていれば空） */
function violations(
  questions: readonly BalanceQuestion[],
  level: BalanceLevelId,
  count: number,
): string[] {
  const found: string[] = []
  if (questions.length !== count) found.push('問題数')
  if (new Set(questions.map((q) => idsOf(q).join('-'))).size !== count) found.push('同じ組')

  const ids = questions.flatMap(idsOf)
  if (ids.some((id) => ids.filter((other) => other === id).length > MAX_ITEM_USES)) {
    found.push('同じ物の回数')
  }

  const { min, max } = LEVEL_RATIOS[level]
  questions.forEach((q, i) => {
    const ratio = q.heavier.weight / q.lighter.weight
    if (ratio < min || ratio >= max) found.push(`${i}：重さの比`)
    if (!q.tray.includes(q.heavier) || !q.tray.includes(q.lighter)) found.push(`${i}：置き場`)
    const previous = questions[i - 1]
    if (previous && idsOf(previous).some((id) => idsOf(q).includes(id))) {
      found.push(`${i}：続けて同じ物`)
    }
    // この問題までの、続けてはいけない数の問題で、重い物がすべて同じ側にあるか
    const recent = questions.slice(Math.max(0, i - MAX_SAME_SIDE_IN_A_ROW), i + 1)
    const sides = new Set(recent.map((r) => r.tray[0] === r.heavier))
    if (recent.length > MAX_SAME_SIDE_IN_A_ROW && sides.size === 1) found.push(`${i}：同じ側`)
  })
  return found
}

describe('toBalanceLevel', () => {
  it('知らない値・null は やさしい にする', () => {
    expect(LEVELS.map(toBalanceLevel)).toEqual(LEVELS)
    expect(toBalanceLevel(null)).toBe('easy')
    expect(toBalanceLevel('unknown')).toBe('easy')
  })
})

describe('listPairs', () => {
  it('レベルごとの組の数が、要件書のとおり', () => {
    expect(LEVELS.map((level) => listPairs(level).length)).toEqual([98, 39, 21])
  })

  it('重さの比がレベルの範囲に入り、どの組もちょうど 1 つのレベルに入る', () => {
    const keys = LEVELS.flatMap((level) =>
      listPairs(level).map(({ heavier, lighter }) => {
        const ratio = heavier.weight / lighter.weight
        expect(ratio).toBeGreaterThanOrEqual(LEVEL_RATIOS[level].min)
        expect(ratio).toBeLessThan(LEVEL_RATIOS[level].max)
        return `${heavier.id}-${lighter.id}`
      }),
    )
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('ちょうど 3 倍・10 倍・100 倍の組は、その値から始まるレベルに入る', () => {
    const has = (level: BalanceLevelId, heavier: string, lighter: string) =>
      listPairs(level).some((p) => p.heavier.id === heavier && p.lighter.id === lighter)
    expect(has('hard', 'apple', 'mandarin')).toBe(true)
    expect(has('normal', 'cat', 'umbrella')).toBe(true)
    expect(has('hard', 'cat', 'umbrella')).toBe(false)
    expect(has('easy', 'mandarin', 'maple-leaf')).toBe(true)
    expect(has('normal', 'mandarin', 'maple-leaf')).toBe(false)
  })

  it('むずかしいには、種類で重さが変わる いぬ を出さない', () => {
    const ids = listPairs('hard').flatMap((p) => [p.heavier.id, p.lighter.id])
    expect(ids).not.toContain('dog')
  })
})

describe('generateQuestions', () => {
  it.each(LEVELS)('%s：どのシード・出題数でも条件を満たす', (level) => {
    for (const count of COUNTS) {
      for (const seed of SEEDS) {
        const questions = generateQuestions(level, count, createSeededRandom(seed))
        expect(violations(questions, level, count)).toEqual([])
      }
    }
  })

  it.each(LEVELS)('%s：乱数が端の値で固定でも作れる', (level) => {
    for (const value of [0, 0.999]) {
      expect(
        violations(
          generateQuestions(level, 15, () => value),
          level,
          15,
        ),
      ).toEqual([])
    }
  })

  it.each(LEVELS)('%s：15 問を 1000 通りのシードで作っても、作れなくならない', (level) => {
    for (let seed = 1; seed <= 1000; seed++) {
      expect(generateQuestions(level, 15, createSeededRandom(seed))).toHaveLength(15)
    }
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('normal', 10, createSeededRandom(7))).toEqual(
      generateQuestions('normal', 10, createSeededRandom(7)),
    )
  })

  it('0 問は空。負・小数・上限をこえる数は RangeError', () => {
    expect(generateQuestions('easy', 0)).toEqual([])
    for (const count of [-1, 1.5, MAX_QUESTION_COUNT + 1]) {
      expect(() => generateQuestions('hard', count)).toThrow(RangeError)
    }
  })
})

describe('盤の操作', () => {
  it('物を選ぶ・やめる・選び直す', () => {
    const selected = toggleSelect(empty, 'cat')
    expect(selected.selected).toBe('cat')
    expect(toggleSelect(selected, 'cat').selected).toBeNull()
    expect(toggleSelect(selected, 'elephant').selected).toBe('elephant')
  })

  it('皿に置くと、選んだ状態が解除される', () => {
    const state = placeItem(toggleSelect(empty, 'cat'), 'cat', 'left')
    expect(state).toEqual({ pans: { left: 'cat', right: null }, selected: null })
  })

  it('もう一方の皿へ移すと、もとの皿があく', () => {
    const state = placeItem(placeItem(empty, 'cat', 'left'), 'cat', 'right')
    expect(state.pans).toEqual({ left: null, right: 'cat' })
  })

  it('ほかの物がのっている皿には置けず、置き場に戻る', () => {
    const state = placeItem(placeItem(empty, 'cat', 'left'), 'elephant', 'left')
    expect(state.pans).toEqual({ left: 'cat', right: null })
  })

  it('置き場に戻すと、皿があき、選んだ状態も解除される', () => {
    const state = toggleSelect(placeItem(empty, 'cat', 'left'), 'cat')
    expect(returnToTray(state, 'cat')).toEqual(empty)
  })

  it('元の状態を書きかえない', () => {
    const state = createEmptyState()
    placeItem(state, 'cat', 'left')
    toggleSelect(state, 'cat')
    expect(state).toEqual(createEmptyState())
  })
})

describe('判定と傾き', () => {
  const heavyRight = placeItem(placeItem(empty, 'elephant', 'right'), 'cat', 'left')
  const heavyLeft = placeItem(placeItem(empty, 'elephant', 'left'), 'cat', 'right')

  it('両方の皿にのったら、置き終わり', () => {
    expect(isComplete(empty)).toBe(false)
    expect(isComplete(placeItem(empty, 'cat', 'left'))).toBe(false)
    expect(isComplete(heavyRight)).toBe(true)
  })

  it('重いほうが右、軽いほうが左なら正解', () => {
    expect(isCorrect(question, heavyRight)).toBe(true)
    expect(isCorrect(question, heavyLeft)).toBe(false)
    expect(isCorrect(question, placeItem(empty, 'elephant', 'right'))).toBe(false)
  })

  it('何ものっていなければ水平', () => {
    expect(tiltOf(question, empty)).toBe(0)
  })

  it('1 つだけなら、どちらの物でものせたほうへ同じだけ少し傾く', () => {
    for (const id of ['elephant', 'cat']) {
      expect(tiltOf(question, placeItem(empty, id, 'right'))).toBe(FIRST_TILT)
      expect(tiltOf(question, placeItem(empty, id, 'left'))).toBe(-FIRST_TILT)
    }
  })

  it('2 つのったら、実際に重いほうへ大きく傾く', () => {
    expect(tiltOf(question, heavyRight)).toBe(1)
    expect(tiltOf(question, heavyLeft)).toBe(-1)
  })
})

describe('resolvePan', () => {
  const pans: readonly PanPlace[] = [
    { side: 'left', rect: { left: 100, top: 100, width: 200, height: 100 } },
    { side: 'right', rect: { left: 320, top: 100, width: 200, height: 100 } },
  ]
  const tray = { left: 150, top: 260, width: 100, height: 100 }
  const far = { x: 900, y: 900 }

  it('物の中心か指が皿の上なら、その皿', () => {
    expect(resolvePan({ x: 200, y: 150 }, far, tray, pans, DROP_MARGIN_PX)).toBe('left')
    expect(resolvePan(far, { x: 420, y: 150 }, tray, pans, DROP_MARGIN_PX)).toBe('right')
  })

  it('余裕の分だけ外でも入り、それより遠ければ入らない', () => {
    const below = (gap: number) => ({ x: 200, y: 200 + gap })
    expect(resolvePan(below(DROP_MARGIN_PX), far, tray, pans, DROP_MARGIN_PX)).toBe('left')
    expect(resolvePan(below(DROP_MARGIN_PX + 1), far, tray, pans, DROP_MARGIN_PX)).toBeNull()
  })

  it('2 つの皿の間なら、物の中心に近いほう', () => {
    expect(resolvePan({ x: 305, y: 150 }, far, tray, pans, DROP_MARGIN_PX)).toBe('left')
    expect(resolvePan({ x: 315, y: 150 }, far, tray, pans, DROP_MARGIN_PX)).toBe('right')
  })

  it('候補の皿がなければ入れない', () => {
    expect(resolvePan({ x: 200, y: 150 }, far, tray, [], DROP_MARGIN_PX)).toBeNull()
  })

  it('指がまだ元の場所の上なら入れない。元の場所がなければ（皿の物なら）入る', () => {
    const center = { x: 200, y: 220 }
    const finger = { x: 200, y: 268 }
    expect(resolvePan(center, finger, tray, pans, DROP_MARGIN_PX)).toBeNull()
    expect(resolvePan(center, finger, null, pans, DROP_MARGIN_PX)).toBe('left')
  })
})

describe('generateRun', () => {
  it('どのレベルでも「何問とけるか」の 120 問を作れ、同じ問題が続かない', () => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const questions = generateRun(level, 120, createSeededRandom(seed))
        expect(questions).toHaveLength(120)
        questions.forEach((question, i) => expect(question).not.toEqual(questions[i - 1]))
      }
    }
  })
})
