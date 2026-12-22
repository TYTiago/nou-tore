import { onBeforeUnmount, readonly, ref } from 'vue'
import { GAP_MS, LEAD_IN_MS, LIT_MS } from './constants'

/**
 * マスを 1 つずつ順に光らせる（順番おぼえ専用）。
 * start で leadInMs 待ってから、各マスを LIT_MS 光らせ GAP_MS 消す、をくり返し、最後に onDone を呼ぶ。
 * コンポーネントが外れたらタイマーを止める（「やめる」のあとに onDone が呼ばれないように）
 */
export function useLightSequence() {
  const litCellId = ref<number | null>(null)
  let timer: ReturnType<typeof setTimeout> | null = null

  function schedule(ms: number, action: () => void): void {
    timer = setTimeout(() => {
      timer = null
      action()
    }, ms)
  }

  function stop(): void {
    if (timer !== null) clearTimeout(timer)
    timer = null
    litCellId.value = null
  }

  function start(
    sequence: readonly number[],
    onDone: () => void,
    leadInMs: number = LEAD_IN_MS,
  ): void {
    stop()
    const lightAt = (step: number): void => {
      const cellId = sequence[step]
      if (cellId === undefined) {
        onDone()
        return
      }
      litCellId.value = cellId
      schedule(LIT_MS, () => {
        litCellId.value = null
        schedule(GAP_MS, () => lightAt(step + 1))
      })
    }
    schedule(leadInMs, () => lightAt(0))
  }

  onBeforeUnmount(stop)

  return { litCellId: readonly(litCellId), start, stop }
}
