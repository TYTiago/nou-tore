/** 0 以上 1 未満の数を返す乱数関数。テストではシード付きのものに差し替える */
export type RandomFn = () => number

/** min 以上 max 以下の整数を返す */
export function randomInt(min: number, max: number, random: RandomFn = Math.random): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new RangeError(`randomInt: 範囲が正しくありません（min=${min}, max=${max}）`)
  }
  return min + Math.floor(random() * (max - min + 1))
}

/** 配列をシャッフルした新しい配列を返す（元の配列は変更しない） */
export function shuffle<T>(items: readonly T[], random: RandomFn = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i, random)
    // noUncheckedIndexedAccess のため、範囲内であることが明らかでも一度変数に取り出す
    const a = result[i] as T
    result[i] = result[j] as T
    result[j] = a
  }
  return result
}

/** 配列からランダムに 1 つ選ぶ */
export function pickOne<T>(items: readonly T[], random: RandomFn = Math.random): T {
  if (items.length === 0) {
    throw new RangeError('pickOne: 空の配列からは選べません')
  }
  // 添字は 0〜length-1 の範囲内（空配列は上で除外済み）
  return items[randomInt(0, items.length - 1, random)] as T
}

/** 同じシードなら同じ数列を返す乱数関数を作る（mulberry32） */
export function createSeededRandom(seed: number): RandomFn {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 配列から count 個を重ならないように選ぶ（元の配列は変更しない。選んだ順に返す） */
export function sample<T>(items: readonly T[], count: number, random: RandomFn = Math.random): T[] {
  if (!Number.isInteger(count) || count < 0 || count > items.length) {
    throw new RangeError(`sample: 個数が正しくありません（count=${count}, length=${items.length}）`)
  }
  // 前から count 個だけシャッフルする（Fisher–Yates の途中まで）。
  // 配列が大きくても速いよう、コピーせずに入れかえた位置だけを覚えておく
  const moved = new Map<number, number>()
  const result: T[] = []
  for (let i = 0; i < count; i++) {
    const j = randomInt(i, items.length - 1, random)
    const picked = moved.get(j) ?? j
    moved.set(j, moved.get(i) ?? i)
    // 添字は 0〜length-1 の範囲内（count ≦ length は上で確かめ済み）
    result.push(items[picked] as T)
  }
  return result
}
