import type { HistoryEntry } from './HistoryEntry'

/** Earlier configs, as their texts. */
export interface History {
  /** Nothing when the newest has the same text */
  add(text: string, date: Date): void
  /** newest first */
  entries(): HistoryEntry[]
}
