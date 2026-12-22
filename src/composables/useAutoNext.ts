import { computed, onScopeDispose, ref, watch } from 'vue'
import { useGameSession } from './useGameSession'
import { useTapGuard } from './useTapGuard'

/** 正解の ○ を見せてから、自動で次の問題へ進むまでの時間 */
export const AUTO_NEXT_MS = 2000
/** 自動で進んだ直後に、タップを受け付けない時間（「次へ」を押そうとした指で、次の問題の答えを押さないように） */
export const AUTO_NEXT_LOCK_MS = 600

/**
 * 正解したら、「次へ」を押さなくても少し待って次の問題（最後の問題なら結果画面）へ進む。
 * 「やめる」の確認を出している間・ボタンの押下を処理している間は待ち、終わったら最初から数え直す。
 * 待っている間に「次へ」を押したときは、next が isCorrect を false に戻す（または画面が変わる）ので二重に進まない。
 */
export function useAutoNext(isCorrect: () => boolean, next: () => void): void {
  const session = useGameSession()
  const { locked, lockFor } = useTapGuard()
  /** この問題で、もう自動で進んだ（最後の問題では正解のまま残るので、くり返さないようにする） */
  const advanced = ref(false)
  const waiting = computed(
    () => isCorrect() && !advanced.value && !locked.value && !(session?.paused.value ?? false),
  )
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(
    isCorrect,
    () => {
      advanced.value = false
    },
    { flush: 'sync' },
  )
  watch(
    waiting,
    (value) => {
      clearTimeout(timer)
      if (!value) return
      timer = setTimeout(() => {
        advanced.value = true
        void lockFor(AUTO_NEXT_LOCK_MS)
        next()
      }, AUTO_NEXT_MS)
    },
    // 押した瞬間に止める（描画を待つと、押下の処理と重なって二重に進むことがある）
    { immediate: true, flush: 'sync' },
  )
  onScopeDispose(() => clearTimeout(timer))
}
