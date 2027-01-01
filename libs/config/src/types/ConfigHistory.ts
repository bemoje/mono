import type { ConfigHistoryEntry } from './ConfigHistoryEntry'

/** Earlier configs, as their texts. */
export interface ConfigHistory {
  /** Nothing when the newest has the same text */
  add(text: string, date: Date): void
  /** newest first */
  entries(): ConfigHistoryEntry[]
}
