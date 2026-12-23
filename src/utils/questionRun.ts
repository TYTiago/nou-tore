/** 1 回に作る問題の数。どのゲーム・レベルでも必ず作れる数（共通の出題数のいちばん多いもの） */
export const RUN_BATCH_SIZE = 15
/** 新しい問題がこの回数続けて出なければ、ひととおり出し終わったとみなす */
const MAX_EMPTY_BATCHES = 5

interface QuestionRunOptions<T> {
  readonly count: number
  /** size 問を作る */
  readonly createBatch: (size: number) => T[]
  /** 同じ問題かどうかを決める文字列 */
  readonly keyOf: (question: T) => string
  /** ひととおり出し終わるまで、同じ問題を出さない。false なら、続けて出さないだけ */
  readonly unique: boolean
}

/**
 * count 問の問題を作る。15 問以下なら createBatch(count) をそのまま返す。
 * それより多いとき（「何問とけるか」）は、15 問ずつ作ってつなげる。
 */
export function createQuestionRun<T>(options: QuestionRunOptions<T>): T[] {
  const { count, createBatch, keyOf, unique } = options
  if (count <= RUN_BATCH_SIZE) return createBatch(count)
  if (!Number.isInteger(count)) {
    throw new RangeError(`createQuestionRun: 出題数が正しくありません（${count}）`)
  }

  const questions: T[] = []
  const used = new Set<string>()
  let lastKey: string | null = null
  let emptyBatches = 0
  /** 出した問題を忘れたあと、まだ 1 問も足せていない */
  let justCleared = false

  while (questions.length < count) {
    const before = questions.length
    for (const question of createBatch(RUN_BATCH_SIZE)) {
      if (questions.length === count) break
      const key = keyOf(question)
      if (key === lastKey || (unique && used.has(key))) continue
      questions.push(question)
      used.add(key)
      lastKey = key
    }
    if (questions.length > before) {
      emptyBatches = 0
      justCleared = false
    } else if (++emptyBatches >= MAX_EMPTY_BATCHES) {
      if (justCleared) throw new RangeError('createQuestionRun: 問題の種類が足りません')
      used.clear()
      emptyBatches = 0
      justCleared = true
    }
  }
  return questions
}
