import { inject, provide, type InjectionKey, type Ref } from 'vue'

/** タイムアタックの時計と、問題画面の部品の間の受け渡し（PlaySession が提供する） */
export interface PlayTimingControl {
  /** 残り時間の割合（1 → 0）。帯を出さないモードは null */
  readonly remainingRatio: Readonly<Ref<number | null>>
  /** 全部の問題数（「／ 10問」）を出すか。「何問とけるか」は決まっていないので出さない */
  readonly showsTotal: boolean
  /** 時計を止める。返り値を呼ぶと解除する */
  hold: () => () => void
  /** 問題の枠が画面に出た（出ている間だけ時計が進む）。返り値は、枠が消えたときに呼ぶ */
  attachFrame: () => () => void
  /** 今の問題の正誤が決まったか（「次へ」で進むまで時計を止める） */
  setDecided: (decided: boolean) => void
}

const PLAY_TIMING_KEY: InjectionKey<PlayTimingControl> = Symbol('playTiming')

export function providePlayTiming(timing: PlayTimingControl): void {
  provide(PLAY_TIMING_KEY, timing)
}

/** PlaySession の中でなければ null を返す */
export function usePlayTiming(): PlayTimingControl | null {
  return inject(PLAY_TIMING_KEY, null)
}
