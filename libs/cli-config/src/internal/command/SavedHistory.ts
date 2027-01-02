import type { ConfigHistory } from '@bemoje/config/ConfigHistory'

/** The copies of earlier configs, and the directory that they are in. */
export type SavedHistory = {
  history: ConfigHistory
  historyDirpath: string
}
