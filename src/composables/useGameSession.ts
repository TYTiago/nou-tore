import { inject, provide, type InjectionKey, type Ref } from 'vue'

/** 問題画面の共通の操作（共通基盤の GamePlayView が提供する） */
export interface GameSession {
  /** 「やめる」が押されたとき（確認ダイアログを出す） */
  requestQuit: () => void
  /** 「やめる」の確認を出している（自動で次の問題へ進むのを止める） */
  readonly paused: Readonly<Ref<boolean>>
}

const GAME_SESSION_KEY: InjectionKey<GameSession> = Symbol('gameSession')

export function provideGameSession(session: GameSession): void {
  provide(GAME_SESSION_KEY, session)
}

/** GamePlayView の中でなければ null を返す */
export function useGameSession(): GameSession | null {
  return inject(GAME_SESSION_KEY, null)
}
