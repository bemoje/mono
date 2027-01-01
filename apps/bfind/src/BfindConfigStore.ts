import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { JSON_BACKSLASH_HINT } from './constants'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { omit } from 'es-toolkit/object/omit'
import { toError } from '@bemoje/fn/toError'

// Settings that there are no longer: a config that has one loads, and is
// written without it
const REMOVED_SETTINGS = ['relativeAtGitRoot', 'defaultActions'] as const

/**
 * The config of bfind, kept as another one keeps it: for a text that cannot be read, the error also says what is often
 * wrong. A setting that was removed is left out of what it says.
 */
export class BfindConfigStore<T> implements ConfigStore<T> {
  constructor(readonly store: ConfigStore<T>) {}

  read(): string | undefined {
    return this.store.read()
  }

  parse(text: string): unknown {
    const content = this.parseWithHint(text)
    return isPlainObject(content) ? omit(content, REMOVED_SETTINGS) : content
  }

  write(content: T): string {
    return this.store.write(content)
  }

  private parseWithHint(text: string): unknown {
    try {
      return this.store.parse(text)
    } catch (error) {
      // the same error, whose cause says that the text is the problem
      const failure = toError(error)
      failure.message = `${failure.message}\n${JSON_BACKSLASH_HINT}`
      throw failure
    }
  }
}
