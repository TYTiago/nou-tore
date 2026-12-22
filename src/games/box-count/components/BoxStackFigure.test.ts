import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { LEVEL_RULES } from '../logic'
import BoxStackFigure from './BoxStackFigure.vue'

const FACES_PER_BOX = 3
const EDGES_PER_BOX = 9

function mountFigure(showHidden: boolean) {
  return mount(BoxStackFigure, {
    props: {
      heights: [
        [1, 1, 0],
        [2, 1, 0],
        [0, 0, 0],
      ],
      rule: LEVEL_RULES.normal,
      hiddenBoxes: [{ x: 0, y: 1, z: 0 }],
      showHidden,
    },
  })
}

describe('BoxStackFigure', () => {
  it('床と、箱の数 × 3 つの面を描く', () => {
    const wrapper = mountFigure(false)
    expect(wrapper.findAll('.floor')).toHaveLength(1)
    expect(wrapper.findAll('.box polygon')).toHaveLength(5 * FACES_PER_BOX)
  })

  it('showHidden のときだけ、かくれた箱の 9 本の辺を点線で重ねる', () => {
    expect(mountFigure(false).findAll('.hidden-edge')).toHaveLength(0)
    expect(mountFigure(true).findAll('.hidden-edge')).toHaveLength(EDGES_PER_BOX)
  })

  it('読み上げの名前に、答えの数を出さない', () => {
    const svg = mountFigure(true).get('svg')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('つみかさなった はこ')
  })
})
