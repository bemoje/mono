import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigState } from './ConfigState'
import { isConfigFailure } from './isConfigFailure'
import { loadWithMistakes } from './loadWithMistakes'
import { toError } from '@bemoje/fn/toError'

/** Loads the file and keeps what is wrong with it. Gives what it says, nothing of a config that cannot be read. */
export function loadAsFarAsValid(state: ConfigState, file: ConfigFile<object>): unknown {
  try {
    const { content, mistakes } = loadWithMistakes(file)
    state.mistakes = mistakes
    state.failure = undefined
    return content
  } catch (error) {
    const failure = toError(error)
    if (!isConfigFailure(failure)) {
      throw failure
    }
    state.mistakes = []
    state.failure = failure
    return undefined
  }
}
