import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { provideQuestionProgress, useNextLabel, type QuestionProgress } from './useQuestionProgress'

function labelOf(isLast: boolean, progress?: QuestionProgress): string {
  const Child = defineComponent(() => {
    const label = useNextLabel(ref(isLast))
    return () => h('p', label.value)
  })
  const Parent = defineComponent(() => {
    if (progress) provideQuestionProgress(ref(progress))
    return () => h(Child)
  })
  return mount(Parent).text()
}

describe('useNextLabel', () => {
  it('1 つのゲームだけのときは、最後の問題で「結果を見る」', () => {
    expect(labelOf(false)).toBe('次へ')
    expect(labelOf(true)).toBe('結果を見る')
  })

  it('全体の番号があるときは、全体の最後の問題だけ「結果を見る」', () => {
    expect(labelOf(true, { current: 4, total: 5 })).toBe('次へ')
    expect(labelOf(true, { current: 5, total: 5 })).toBe('結果を見る')
    expect(labelOf(false, { current: 5, total: 5 })).toBe('次へ')
  })
})
