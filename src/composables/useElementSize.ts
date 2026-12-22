import { onScopeDispose, readonly, ref, watch, type Ref } from 'vue'

export interface ElementSize {
  readonly width: number
  readonly height: number
}

/**
 * 要素の幅と高さ（px）。大きさが変わると更新する。要素がまだない間は 0。
 * 大きさを CSS だけでは決められないとき（中身の詰め方を計算するときなど）に使う。
 * 中身の大きさで変わる要素には使わない（計算と大きさの変化がくり返されるため）。
 */
export function useElementSize(
  target: Readonly<Ref<HTMLElement | null>>,
): Readonly<Ref<ElementSize>> {
  const size = ref<ElementSize>({ width: 0, height: 0 })

  function update(): void {
    const width = target.value?.clientWidth ?? 0
    const height = target.value?.clientHeight ?? 0
    if (width === size.value.width && height === size.value.height) return
    size.value = { width, height }
  }

  const observer = new ResizeObserver(update)
  watch(
    target,
    (element) => {
      observer.disconnect()
      if (element) observer.observe(element)
      update()
    },
    { immediate: true, flush: 'post' },
  )
  onScopeDispose(() => observer.disconnect())

  return readonly(size)
}
