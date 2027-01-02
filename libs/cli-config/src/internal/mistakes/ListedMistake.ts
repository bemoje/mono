import type { ConfigMistake } from '../../types/ConfigMistake'

/** A mistake that only `config check` lists, with the commands that it stops. Loading the config does not find it. */
export type ListedMistake = ConfigMistake & {
  /** What the mistake stops, as the end of a sentence that starts with "stops". */
  stops: string
}
