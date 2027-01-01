import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigState } from './ConfigState'
import { assertConfigFailure } from './assertConfigFailure'
import { loadWithMistakes } from './loadWithMistakes'

/** Loads the file and keeps what is wrong with it. Gives what it says, nothing of a config that cannot be read. */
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
