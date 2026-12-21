import { computed, onScopeDispose, shallowRef } from 'vue'
import { movedBeyond, type Point } from '@/utils/pointer'

/** これ以下の移動はタップとみなす（手の震え対策） */
export const DRAG_THRESHOLD_PX = 16
/** 続けてのタップ（同じ要素・同じ場所）を無視する時間（誤タップ対策） */
export const TAP_DEBOUNCE_MS = 300
/** ドラッグ中のものを指より上にずらす量（指で隠れないように） */
export const DRAG_LIFT_PX = 48

export interface DragState<T> {
  readonly item: T
  /** ドラッグ中のものの中心の位置（指の位置から lift だけ上） */
  readonly point: Point
  /** 指を置いた位置（掴んだ位置とものの中心のずれを使う場合のため） */
  readonly origin: Point
}

interface ActiveGesture<T> {
  readonly pointerId: number
  readonly item: T
  readonly start: Point
  readonly draggable: boolean
  /** ドラッグできない要素で、タップとみなせないほど指が動いた */
  cancelled: boolean
}

/**
 * Pointer Events で、タップとドラッグを判別する（指・タッチペン・マウスのどれでも動く）。
 * - 移動が DRAG_THRESHOLD_PX 以下のまま離したら onTap
 * - それより動いたらドラッグとし、離したときに onDrop（位置はドラッグ中のものの中心）
 * どこに置けるかはこの composable では判断しない。
 * 使う側は、操作エリアに `touch-action: none` を指定すること。
 *
 * pointerdown は各要素で受け、そのあとの move・up・cancel は window で受ける
 * （ドラッグ中に元の要素の上から指が外れても追えるように）。
 * 操作中に画面の幅が変わったとき（端末の向きを変えたとき）は、操作を取り消す（pointercancel と同じ扱い）。
 */
export function usePointerDrag<T>(options: {
  onTap: (item: T) => void
  onDrop: (item: T, point: Point) => void
  threshold?: number
  /** ドラッグ中のものを指より上にずらす量（px）。省略時は DRAG_LIFT_PX。指の真下に合わせるときは 0 */
  lift?: number
  /**
   * 「同じ要素へのタップか」を判定するためのキー。省略時は item そのもので比べる。
   * 描画のたびに item のオブジェクトを作り直す場合は必ず指定すること（続けてのタップを無視できないため）
   */
  itemKey?: (item: T) => unknown
}) {
  const threshold = options.threshold ?? DRAG_THRESHOLD_PX
  const lift = options.lift ?? DRAG_LIFT_PX
  const itemKey = options.itemKey ?? ((item: T) => item)
  const dragging = shallowRef<DragState<T> | null>(null)
  /** 指を置いている要素（ドラッグになる前も含む。掴んだことを見た目で返すため） */
  const pressing = shallowRef<T | null>(null)
  let active: ActiveGesture<T> | null = null
  let lastTap: { key: unknown; point: Point; time: number } | null = null
  /** 操作を始めたときの画面の幅（向きを変えたことを見分ける） */
  let startWidth = 0

  function liftedPoint(event: PointerEvent): Point {
    return { x: event.clientX, y: event.clientY - lift }
  }

  function onPointerMove(event: PointerEvent): void {
    if (!active || event.pointerId !== active.pointerId) return
    // ボタンを押していない動き＝離した合図（pointerup）を受け取れなかった（マウスを画面の外で離した など）
    if (event.buttons === 0) {
      finish()
      return
    }
    if (active.cancelled) return
    if (!dragging.value) {
      if (!movedBeyond(active.start, { x: event.clientX, y: event.clientY }, threshold)) return
      if (!active.draggable) {
        active.cancelled = true
        return
      }
    }
    dragging.value = { item: active.item, point: liftedPoint(event), origin: active.start }
  }

  function onPointerUp(event: PointerEvent): void {
    if (!active || event.pointerId !== active.pointerId) return
    const gesture = active
    const wasDragging = dragging.value !== null
    finish()
    if (wasDragging) {
      options.onDrop(gesture.item, liftedPoint(event))
    } else if (!gesture.cancelled) {
      tap(gesture.item, gesture.start)
    }
  }

  function onPointerCancel(event: PointerEvent): void {
    if (active && event.pointerId === active.pointerId) finish()
  }

  /** 高さだけの変化（アドレスバーの出入り）では取り消さない */
  function onResize(): void {
    if (window.innerWidth !== startWidth) finish()
  }

  /**
   * 続けてのタップは無視する。同じ要素に加えて、同じ場所（threshold 以内）のタップも無視する
   * （タップで表示が変わり、同じ場所に別の要素が出てきた場合の二度押し対策）
   */
  function tap(item: T, point: Point): void {
    const key = itemKey(item)
    const time = Date.now()
    if (
      lastTap &&
      time - lastTap.time < TAP_DEBOUNCE_MS &&
      (lastTap.key === key || !movedBeyond(lastTap.point, point, threshold))
    ) {
      return
    }
    lastTap = { key, point, time }
    options.onTap(item)
  }

  function finish(): void {
    active = null
    dragging.value = null
    pressing.value = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    window.removeEventListener('resize', onResize)
  }

  function start(item: T, draggable: boolean, event: PointerEvent): void {
    // 操作中は別の指を無視する。主ボタン以外（マウスの右クリックなど）も無視する。
    // isPrimary は見ない（画面に手のひらや支える指が先に触れていても操作できるように）
    if (active || event.button !== 0) return
    event.preventDefault()
    active = {
      pointerId: event.pointerId,
      item,
      start: { x: event.clientX, y: event.clientY },
      draggable,
      cancelled: false,
    }
    pressing.value = item
    startWidth = window.innerWidth
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)
    window.addEventListener('resize', onResize)
  }

  /**
   * 操作できる要素に v-bind で付けるリスナー。
   * draggable: false の要素（マスなど）はタップだけを受け付ける。
   * 親子の要素が両方リスナーを持つ場合は、先に受けた子の操作になる。
   */
  function handlers(item: T, { draggable = true }: { draggable?: boolean } = {}) {
    return { onPointerdown: (event: PointerEvent) => start(item, draggable, event) }
  }

  onScopeDispose(finish)

  return {
    dragging: computed(() => dragging.value),
    pressing: computed(() => pressing.value),
    handlers,
    /** 操作を取り消す（onDrop・onTap は呼ばない） */
    cancel: finish,
  }
}
