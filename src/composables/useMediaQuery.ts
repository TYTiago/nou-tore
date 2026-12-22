import { onScopeDispose, readonly, ref, type Ref } from 'vue'

/**
 * 画面の区分（docs/design/responsive-layout.md 6.1）。
 * CSS のメディアクエリでは変数が使えないため、CSS には同じ数値を直接書いている（tokens.css の先頭のコメント）。
 */
/** せまい画面（スマホの縦向き） */
export const NARROW_SCREEN_QUERY = '(max-width: 599px)'

/** 縦向き・幅 999px 以下（横に並べず、上から下へ 1 列に並べる画面） */
export const STACKED_LAYOUT_QUERY = '(orientation: portrait), (max-width: 999px)'

/** メディアクエリが合うかどうか。画面の大きさ・向きが変わると更新される */
export function useMediaQuery(query: string): Readonly<Ref<boolean>> {
  const list = window.matchMedia(query)
  const matches = ref(list.matches)

  function onChange(event: MediaQueryListEvent): void {
    matches.value = event.matches
  }

  list.addEventListener('change', onChange)
  onScopeDispose(() => list.removeEventListener('change', onChange))

  return readonly(matches)
}
