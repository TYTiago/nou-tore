/**
 * sessionStorage を安全に読み書きする。
 * プライベートモードなどで使えない場合も例外を外に出さず、読めなければ null を返す。
 */

/** 保存されている JSON を読む。型は呼び出し側で必ず検証すること */
export function readSessionJson(key: string): unknown {
  try {
    const raw = window.sessionStorage.getItem(key)
    return raw === null ? null : (JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

/** JSON として保存する。保存できなかった場合は false を返す */
export function writeSessionJson(key: string, value: unknown): boolean {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeSessionItem(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // 消せなくても画面の動作には影響しない
  }
}
