import type { Data } from './types/Data'
import type { History } from './types/History'
import util from 'node:util'
import type { Validation } from './types/Validation'

/**
 * A config: read, checked, filled in with its defaults and written by the parts it is handed. With a history, every
 * config it loads or writes is added to it, and so is one that is replaced whole, as it is.
 */
export class ConfigFile<T> {
  /** where the config is kept */
  readonly data: Data<T>
  /** how it is checked */
  readonly validation: Validation<T>
  /** the earlier configs, if they are kept */
  readonly history?: History

  constructor({ data, validation, history }: { data: Data<T>; validation: Validation<T>; history?: History }) {
    this.data = data
    this.validation = validation
    this.history = history
  }

  /** The config with its defaults filled in, which is written when that changed it, and when there was none. */
  load(): T {
    const text = this.data.read()
    if (text === undefined) {
      return this.save(this.validation.applyDefaults(undefined))
    }
    const config = this.validation.applyDefaults(this.data.parse(text))
    // Parsed anew: filling in the defaults may change what it is handed
    if (!util.isDeepStrictEqual(this.data.parse(text), config)) {
      return this.save(config)
    }
    this.keep(text)
    return config
  }

  /** Writes what `change` makes of the config. */
  update(change: (config: T) => T): T {
    return this.save(this.validation.applyDefaults(change(this.load())))
  }

  /** Replaces the config with the defaults. */
  reset(): T {
    this.keepCurrent()
    return this.save(this.validation.applyDefaults(undefined))
  }

  /** Replaces the config with that of the text. Throws for a text that is no valid config, and changes nothing then. */
  restore(text: string): T {
    const config = this.validation.applyDefaults(this.data.parse(text))
    this.keepCurrent()
    return this.save(config)
  }

  private save(config: T): T {
    this.keep(this.data.write(config))
    return config
  }

  // As it is: also a text that cannot be read or is not valid
  private keepCurrent(): void {
    const text = this.data.read()
    if (text !== undefined) {
      this.keep(text)
    }
  }

  private keep(text: string): void {
    this.history?.add(text, new Date())
  }
}
