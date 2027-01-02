import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../../types/ConfigMistake'
import { InvalidConfigError } from '../mistakes/InvalidConfigError'
import { inFileOrder } from '../mistakes/inFileOrder'
import { toError } from '@bemoje/fn/toError'

type Loaded = {
  /** The content of the file, with the defaults of its schema filled in. */
  content: unknown
  /** The mistakes, in the order of the file. */
  mistakes: readonly ConfigMistake[]
}

/**
 * Loads the config file, and returns the mistakes of its content in place of throwing them. A file with a mistake is
 * not written.
 *
 * @throws When the file cannot be read, such as a file that is not JSON.
 */
export function loadWithMistakes(file: ConfigFile<object>): Loaded {
  try {
    return { content: file.loadOrDefaults(), mistakes: [] }
  } catch (error) {
    if (error instanceof InvalidConfigError) {
      const { content, mistakes } = error
      return { content, mistakes: inFileOrder(mistakes, content) }
    }
    throw toError(error)
  }
}
