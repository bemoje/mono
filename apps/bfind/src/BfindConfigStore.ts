import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { JSON_BACKSLASH_HINT } from './constants'
import { toError } from '@bemoje/fn/toError'

/**
 * The config of bfind, kept as another one keeps it: for a text that cannot be read, the error also says what is often
 * wrong.
 */
export class BfindConfigStore<T> implements ConfigStore<T> {
  constructor(readonly store: ConfigStore<T>) {}

  read(): string | undefined {
    return this.store.read()
  }

  parse(text: string): unknown {
    try {
      return this.store.parse(text)
    } catch (error) {
      // the same error, whose cause says that the text is the problem
      const failure = toError(error)
      failure.message = `${failure.message}
${JSON_BACKSLASH_HINT}`
      throw failure
    }
  }

  write(content: T): string {
    return this.store.write(content)
  }
}
