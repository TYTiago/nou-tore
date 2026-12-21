import { onScopeDispose, readonly, ref, type Ref } from 'vue'
import { hasMoreBelow } from '@/utils/scroll'

/**
 * 画面の下にまだ続き（スクロールして見る内容）があるか。
 * スクロール・画面の大きさの変化・内容の高さの変化で計算し直す。
 */
export function useScrollMore(): Readonly<Ref<boolean>> {
  const more = ref(false)

  function update(): void {
    more.value = hasMoreBelow({
      scrollTop: window.scrollY,
      viewportHeight: window.innerHeight,
      scrollHeight: document.documentElement.scrollHeight,
    })
  }

  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  const observer = new ResizeObserver(update)
  observer.observe(document.body)
  update()

  onScopeDispose(() => {
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
    observer.disconnect()
  })

  return readonly(more)
}
