import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigState } from './ConfigState'
import { assertConfigFailure } from './assertConfigFailure'
import { loadWithMistakes } from './loadWithMistakes'

/**
 * Loads the config file, and saves its mistakes in the `state`. It returns the content, also when the content has
 * mistakes, and undefined when the file cannot be read.
 *
 * @throws When the error is not about the config, which is a bug.
 */
export function loadAsFarAsValid(state: ConfigState, file: ConfigFile<object>): unknown {
  try {
    const { content, mistakes } = loadWithMistakes(file)
    state.mistakes = mistakes
    state.failure = undefined
    return content
  } catch (error) {
    assertConfigFailure(error)
    state.mistakes = []
    state.failure = error
    return undefined
  }
}
