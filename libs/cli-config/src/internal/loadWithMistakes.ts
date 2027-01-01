import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../types/ConfigMistake'
import { InvalidConfigError } from './InvalidConfigError'
import { toError } from '@bemoje/fn/toError'

type Loaded = {
  /** what the file says, filled in */
  content: unknown
  mistakes: readonly ConfigMistake[]
}

/** Loads the config file, also one with mistakes, which is left as it is. Throws for one that cannot be read. */
export function loadWithMistakes(file: ConfigFile<object>): Loaded {
  try {
    return { content: file.loadOrDefaults(), mistakes: [] }
  } catch (error) {
    if (error instanceof InvalidConfigError) {
      return { content: error.content, mistakes: error.mistakes }
    }
    throw toError(error)
  }
}
