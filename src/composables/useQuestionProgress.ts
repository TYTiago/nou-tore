import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue'

/** 全体の中で何問目か（「おまかせ」のように、いくつかのゲームの問題をつなげて出すとき） */
export interface QuestionProgress {
  /** 何問目か（1 から） */
  readonly current: number
  readonly total: number
  /** 今の問題をとばして次へ進む。あるときだけ、問題の枠に「とばす」を出す */
  readonly skip?: () => void
}

const QUESTION_PROGRESS_KEY: InjectionKey<Readonly<Ref<QuestionProgress>>> =
  Symbol('questionProgress')

export function provideQuestionProgress(progress: Readonly<Ref<QuestionProgress>>): void {
  provide(QUESTION_PROGRESS_KEY, progress)
}

/** 1 つのゲームだけで出しているときは null を返す */
export function useQuestionProgress(): Readonly<Ref<QuestionProgress>> | null {
  return inject(QUESTION_PROGRESS_KEY, null)
}

/**
 * 問題のあとに出すボタンの文言。isLast はそのゲームの最後の問題かどうか。
 * 「おまかせ」の中では、おまかせ全体の最後の問題だけ「結果を見る」にする。
 */
export function useNextLabel(isLast: Readonly<Ref<boolean>>): ComputedRef<string> {
  const progress = useQuestionProgress()
  return computed(() => {
    const showsResult =
      isLast.value && (!progress || progress.value.current >= progress.value.total)
    return showsResult ? '結果を見る' : '次へ'
  })
}
