import type { ConfigHistory } from '@bemoje/config/ConfigHistory'

/** The history of a config file, and the directory that the app keeps it in. */
export type KeptHistory = {
  history: ConfigHistory
  historyDirpath: string
}
