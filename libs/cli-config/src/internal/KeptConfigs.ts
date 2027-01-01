import type { History } from '@bemoje/config/History'

/** The history of a config file, and the directory that the app keeps it in. */
export type KeptConfigs = {
  history: History
  historyDirpath: string
}
