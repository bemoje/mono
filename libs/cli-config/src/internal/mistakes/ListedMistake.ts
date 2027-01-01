import type { ConfigMistake } from '../../types/ConfigMistake'

/** A mistake that only `config check` tells of: no command is stopped by it as the config loads. */
export type ListedMistake = ConfigMistake & {
  /** what it stops, as words that follow "stops" */
  stops: string
}
