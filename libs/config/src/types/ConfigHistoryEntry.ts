/** One earlier config of a history. */
export interface ConfigHistoryEntry {
  /** what it is named by, of no other entry */
  id: string
  /** when it was taken */
  date: Date
  /** its text */
  read(): string
}
