import { onScopeDispose, readonly, ref, type Ref } from 'vue'

/**
 * 画面の区分（docs/design/responsive-layout.md 6.1）。
 * CSS のメディアクエリでは変数が使えないため、CSS には同じ数値を直接書いている（tokens.css の先頭のコメント）。
 */
/** せまい画面（スマホの縦向き） */
export const NARROW_SCREEN_QUERY = '(max-width: 599px)'

/** 縦向き */
export const PORTRAIT_QUERY = '(orientation: portrait)'

/** 低い画面（スマホの横向き・ヘッダーで低くなった小さめのタブレットの横向き） */
export const LOW_SCREEN_QUERY = '(max-height: 559px)'

/** 縦向き・幅 949px 以下（横に並べず、上から下へ 1 列に並べる画面） */
export const STACKED_LAYOUT_QUERY = '(orientation: portrait), (max-width: 949px)'

/** ヘッダーで低くなったタブレットの横向き（Chrome で開いた基準の端末。21cm × 11.3cm） */
export const SHORT_TABLET_QUERY =
  '(orientation: landscape) and (min-width: 950px) and (max-height: 719px)'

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
