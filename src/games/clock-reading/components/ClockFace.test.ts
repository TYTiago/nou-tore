import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ClockFace from './ClockFace.vue'
import { formatTime, hourHandAngle, minuteHandAngle } from '../logic'
import type { ClockTime } from '../types'

const mountFace = (time: ClockTime) => mount(ClockFace, { props: { time } })

/** transform="rotate(角度 100 100)" から角度を取り出す */
function rotationOf(transform: string | undefined): number {
  const match = /^rotate\(([-\d.]+) 100 100\)$/.exec(transform ?? '')
  if (!match) throw new Error(`回転が読み取れません（${transform}）`)
  return Number(match[1])
}

/** 線の長さ（針は中心から真上に描き、回転で向きを変える） */
function lengthOf(attributes: Record<string, string>): number {
  return Number(attributes.y1) - Number(attributes.y2)
}

describe('ClockFace', () => {
  it('数字は 1〜12 の 12 個', () => {
    const numbers = mountFace({ hour: 3, minute: 0 }).findAll('text.number')
    expect(numbers.map((n) => n.text())).toEqual(
      Array.from({ length: 12 }, (_, i) => String(i + 1)),
    )
  })

  it('目盛りは 60 本で、うち太いもの（5分ごと）は 12 本', () => {
    const wrapper = mountFace({ hour: 3, minute: 0 })
    expect(wrapper.findAll('line.tick')).toHaveLength(60)
    expect(wrapper.findAll('line.tick--major')).toHaveLength(12)
  })

  it.each([
    { hour: 3, minute: 30 },
    { hour: 12, minute: 0 },
    { hour: 9, minute: 45 },
  ])('$hour時$minute分：針の回転が時刻どおり', (time) => {
    const wrapper = mountFace(time)
    expect(rotationOf(wrapper.get('.hour-hand').attributes('transform'))).toBe(hourHandAngle(time))
    expect(rotationOf(wrapper.get('.minute-hand').attributes('transform'))).toBe(
      minuteHandAngle(time),
    )
  })

  it('時刻が変わると針も動く', async () => {
    const wrapper = mountFace({ hour: 3, minute: 0 })
    await wrapper.setProps({ time: { hour: 6, minute: 45 } })
    expect(rotationOf(wrapper.get('.hour-hand').attributes('transform'))).toBe(202.5)
    expect(rotationOf(wrapper.get('.minute-hand').attributes('transform'))).toBe(270)
  })

  it('短い針は長い針より短く、別の部品として描く（太さ・色は CSS。見え方は実機で目視確認）', () => {
    const wrapper = mountFace({ hour: 3, minute: 30 })
    const hour = wrapper.get('.hour-hand')
    const minute = wrapper.get('.minute-hand')
    expect(lengthOf(hour.attributes())).toBeLessThan(lengthOf(minute.attributes()))
    expect(hour.classes()).not.toContain('minute-hand')
    expect(minute.classes()).not.toContain('hour-hand')
  })

  it('読み上げは「とけい」だけで、答えになる時刻を含まない', () => {
    const time = { hour: 3, minute: 25 }
    const svg = mountFace(time).get('svg')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('とけい')
    expect(svg.attributes('aria-label')).not.toContain(formatTime(time))
  })
})
