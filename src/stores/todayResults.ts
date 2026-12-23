import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { LIMIT_SECONDS, SPRINT_SECONDS, type PlayTiming } from '@/types/playMode'
import type { PlayRecord } from '@/types/result'
import { readSessionJson, removeSessionItem, writeSessionJson } from '@/utils/storage'

/** sessionStorage のキー。形式を変えたら末尾の版を上げる */
export const TODAY_RESULTS_STORAGE_KEY = 'nou-tore:today-results:v1'

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isOneOf(options: readonly number[], value: unknown): boolean {
  return options.some((option) => option === value)
}

function isPlayTiming(value: unknown): value is PlayTiming {
  if (typeof value !== 'object' || value === null || !('id' in value)) return false
  switch (value.id) {
    case 'normal':
      return true
    case 'sprint':
      return 'limitSeconds' in value && isOneOf(SPRINT_SECONDS, value.limitSeconds)
    case 'limit':
      return 'limitSeconds' in value && isOneOf(LIMIT_SECONDS, value.limitSeconds)
    case 'measure':
      return (
        'elapsedSeconds' in value &&
        (value.elapsedSeconds === null || isNonNegativeInteger(value.elapsedSeconds))
      )
    default:
      return false
  }
}

/** 出題数を決めない（null）のは「何問とけるか」だけ。決めたときは、解いた数がそれをこえない */
function isValidQuestionCount(count: unknown, answered: number, timing: PlayTiming): boolean {
  if (timing.id === 'sprint') return count === null
  return isNonNegativeInteger(count) && answered <= count
}

/** sessionStorage から読んだ値が PlayRecord として正しいか確かめる */
export function isPlayRecord(value: unknown): value is PlayRecord {
  if (typeof value !== 'object' || value === null) return false
  // object であることは確認済み。各プロパティは unknown のまま下で 1 つずつ検証する
  const v = value as Record<string, unknown>
  return (
    typeof v.gameId === 'string' &&
    typeof v.gameTitle === 'string' &&
    isStringOrNull(v.levelId) &&
    isStringOrNull(v.levelLabel) &&
    isNonNegativeInteger(v.answered) &&
    isNonNegativeInteger(v.correct) &&
    typeof v.quit === 'boolean' &&
    v.correct <= v.answered &&
    isPlayTiming(v.timing) &&
    isValidQuestionCount(v.questionCount, v.answered, v.timing)
  )
}

/**
 * タイムアタックができる前の記録（timing がない）を「ふつう」として読む。
 * 更新のお知らせで「今日の成果は消えません」と伝えているため、前の版の記録も残す。
 */
function addMissingTiming(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || 'timing' in value) return value
  return { ...value, timing: { id: 'normal' } }
}

/** 保存されていた値から、正しい形式の記録だけを取り出す */
export function parseRecords(value: unknown): PlayRecord[] {
  return Array.isArray(value) ? value.map(addMissingTiming).filter(isPlayRecord) : []
}

/** 今日の成果（このタブを閉じるまでの成績） */
export const useTodayResultsStore = defineStore('todayResults', () => {
  const records = ref<PlayRecord[]>(parseRecords(readSessionJson(TODAY_RESULTS_STORAGE_KEY)))

  const totalAnswered = computed(() => records.value.reduce((sum, r) => sum + r.answered, 0))
  const totalCorrect = computed(() => records.value.reduce((sum, r) => sum + r.correct, 0))
  const latestRecord = computed(() => records.value.at(-1) ?? null)

  function addRecord(record: PlayRecord): void {
    records.value = [...records.value, record]
    writeSessionJson(TODAY_RESULTS_STORAGE_KEY, records.value)
  }

  /** 次の方に交代するときに、記録をすべて消す */
  function reset(): void {
    records.value = []
    removeSessionItem(TODAY_RESULTS_STORAGE_KEY)
  }

  return { records, totalAnswered, totalCorrect, latestRecord, addRecord, reset }
})
