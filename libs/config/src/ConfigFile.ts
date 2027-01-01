import type { ConfigStore } from './types/ConfigStore'
import type { ConfigHistory } from './types/ConfigHistory'
import util from 'node:util'
import type { ConfigValidator } from './types/ConfigValidator'

/**
 * A config: read, checked, filled in with its defaults and written by the parts it is handed. With a history, every
 * config it loads or writes is added to it, and so is one that is replaced whole, as it is.
 */
export class ConfigFile<T> {
  /** where the config is kept */
  readonly store: ConfigStore<T>
  /** how it is checked */
  readonly validator: ConfigValidator<T>
  /** the earlier configs, if they are kept */
  readonly history?: ConfigHistory

  constructor({
    store,
    validator,
    history,
  }: {
    store: ConfigStore<T>
    validator: ConfigValidator<T>
    history?: ConfigHistory
  }) {
    this.store = store
    this.validator = validator
    this.history = history
  }

  /** The config with its defaults filled in, which is written when that changed it, and when there was none. */
  load(): T {
    const text = this.store.read()
    if (text === undefined) {
      return this.save(this.validator.applyDefaults(undefined))
    }
    const config = this.validator.applyDefaults(this.store.parse(text))
    // Parsed anew: filling in the defaults may change what it is handed
    if (!util.isDeepStrictEqual(this.store.parse(text), config)) {
      return this.save(config)
    }
    this.keep(text)
    return config
  }

  /** Writes what `change` makes of the config. */
  update(change: (config: T) => T): T {
    return this.save(this.validator.applyDefaults(change(this.load())))
  }

  /** Replaces the config with the defaults. */
  reset(): T {
    this.keepCurrent()
    return this.save(this.validator.applyDefaults(undefined))
  }

  /** Replaces the config with that of the text. Throws for a text that is no valid config, and changes nothing then. */
  restore(text: string): T {
    const config = this.validator.applyDefaults(this.store.parse(text))
    this.keepCurrent()
    return this.save(config)
  }

  private save(config: T): T {
    this.keep(this.store.write(config))
    return config
  }

  // As it is: also a text that cannot be read or is not valid
  private keepCurrent(): void {
    const text = this.store.read()
    if (text !== undefined) {
      this.keep(text)
    }
  }

  private keep(text: string): void {
    this.history?.add(text, new Date())
  }
}
