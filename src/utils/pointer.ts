/** 画面上の位置（px） */
export interface Point {
  readonly x: number
  readonly y: number
}

/** 画面上の枠（DOMRect と同じ形） */
export interface Rect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** start から current への移動量が threshold を超えたら true（それまではタップとみなす） */
export function movedBeyond(start: Point, current: Point, threshold: number): boolean {
  return Math.hypot(current.x - start.x, current.y - start.y) > threshold
}

function contains(rect: Rect, point: Point): boolean {
  return (
    point.x >= rect.left &&
    point.x <= rect.left + rect.width &&
    point.y >= rect.top &&
    point.y <= rect.top + rect.height
  )
}

function distanceToCenter(rect: Rect, point: Point): number {
  return Math.hypot(point.x - (rect.left + rect.width / 2), point.y - (rect.top + rect.height / 2))
}

/**
 * point に最も合う枠の key を返す。
 * 枠の中にあればその枠を優先し、なければ中心が maxDistance 以内で最も近い枠。どれもなければ null。
 */
export function findNearestTarget<T>(
  point: Point,
  targets: readonly { readonly key: T; readonly rect: Rect }[],
  maxDistance: number,
): T | null {
  const inside = targets.find((target) => contains(target.rect, point))
  if (inside) return inside.key

  let nearest: T | null = null
  let nearestDistance = Infinity
  for (const target of targets) {
    const distance = distanceToCenter(target.rect, point)
    if (distance <= maxDistance && distance < nearestDistance) {
      nearest = target.key
      nearestDistance = distance
    }
  }
  return nearest
}
