import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach } from 'vitest'

// テストごとに画面を片づける。残っていると、前のテストの画面の「自動で次へ進む」（useAutoNext）が
// アプリ全体で共有しているタップのロックを動かし、次のテストに影響する
enableAutoUnmount(afterEach)

// jsdom には ResizeObserver がない。大きさの変化は起きないものとして、何もしない代わりを置く
globalThis.ResizeObserver ??= class implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
