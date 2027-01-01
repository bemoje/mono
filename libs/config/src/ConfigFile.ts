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
  /** makes what a config of an earlier shape says into the shape of now */
  readonly upgrade?: (content: unknown) => unknown

  constructor({
    store,
    validator,
    history,
    upgrade,
  }: {
    store: ConfigStore<T>
    validator: ConfigValidator<T>
    history?: ConfigHistory
    /** returns what is of the shape of now as it is. It runs on what is loaded or restored, before it is checked */
    upgrade?: (content: unknown) => unknown
  }) {
    this.store = store
    this.validator = validator
    this.history = history
    this.upgrade = upgrade
  }

  /**
   * The config in the shape of now with its defaults filled in, which is written when that changed it, and when there
   * was none.
   */
  load(): T {
    const text = this.store.read()
    if (text === undefined) {
      return this.save(this.validator.applyDefaults(undefined))
    }
    const config = this.configOf(text)
    // also a text that is written over, and only one that is a config
    this.keep(text)
    // Parsed anew: upgrading and filling in the defaults may change what they
    // are handed
    return util.isDeepStrictEqual(this.store.parse(text), config) ? config : this.save(config)
  }

  /** The config as it is loaded. When there is none, the defaults, and nothing is written. */
  loadOrDefaults(): T {
    return this.store.read() === undefined ? this.validator.applyDefaults(undefined) : this.load()
  }

  /** Writes what `change` makes of the config. */
  update(change: (config: T) => T): T {
    return this.save(this.validator.applyDefaults(change(this.loadOrDefaults())))
  }

  /** Replaces the config with the defaults. */
  reset(): T {
    this.keepCurrent()
    return this.save(this.validator.applyDefaults(undefined))
  }

  /** Replaces the config with that of the text. Throws for a text that is no valid config, and changes nothing then. */
  restore(text: string): T {
    const config = this.configOf(text)
    this.keepCurrent()
    return this.save(config)
  }

  private configOf(text: string): T {
    const content = this.store.parse(text)
    return this.validator.applyDefaults(this.upgrade ? this.upgrade(content) : content)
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
