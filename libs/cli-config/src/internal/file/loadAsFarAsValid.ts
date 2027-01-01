import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { KeptConfig } from './KeptConfig'
import { isOfTheConfig } from './isOfTheConfig'
import { loadWithMistakes } from './loadWithMistakes'
import { toError } from '@bemoje/fn/toError'

/** Loads the file and keeps what is wrong with it. Gives what it says, nothing of a config that cannot be read. */
export function loadAsFarAsValid(kept: KeptConfig, file: ConfigFile<object>): unknown {
  try {
    const { content, mistakes } = loadWithMistakes(file)
    kept.mistakes = mistakes
    kept.failure = undefined
    return content
  } catch (error) {
    const failure = toError(error)
    if (!isOfTheConfig(failure)) {
      throw failure
    }
    kept.mistakes = []
    kept.failure = failure
    return undefined
  }
}
