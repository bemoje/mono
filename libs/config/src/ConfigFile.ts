import type { ConfigDataStrategy } from './types/ConfigDataStrategy'
import { ConfigHistory } from './ConfigHistory'
import type { ConfigValidationStrategy } from './types/ConfigValidationStrategy'
import { JsonFileStrategy } from './JsonFileStrategy'
import { SchemaConfigStrategy } from './SchemaConfigStrategy'
import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import util from 'util'

/**
 * Configuration file manager that provides schema validation and file I/O using the Strategy pattern.
 * Ensures that only one instance exists per file path, and allows for loading and updating configuration data with validation and default values applied.
 * With the history option, every config it loads or saves is kept as a copy in the directory of the history, when it
 * differs from the newest one: only the newest are kept, as many as the limit of the history says.
 * The schema is saved beside the config, which names it, for an editor to check the config by.
 */
export class ConfigFile<Schema extends TSchema> {
  protected static instances = new Map<string, ConfigFile<TSchema>>()
  protected readonly data!: ConfigDataStrategy<Static<Schema>>
  protected readonly validation!: ConfigValidationStrategy<Static<Schema>>

  readonly filepath!: string
  readonly schema!: Schema
  readonly history?: ConfigHistory

  constructor(schema: Schema, filepath: string, options: { history?: { dirpath: string; max?: number } } = {}) {
    if (ConfigFile.instances.has(filepath)) {
      return ConfigFile.instances.get(filepath) as ConfigFile<Schema>
    } else {
      ConfigFile.instances.set(filepath, this)
    }

    this.schema = schema
    this.filepath = filepath
    this.data = new JsonFileStrategy<Static<Schema>>(filepath, schema)
    this.validation = new SchemaConfigStrategy(schema)
    this.history = options.history && new ConfigHistory(options.history.dirpath, options.history.max)
  }

  load(): Static<Schema> {
    const config = this.data.load()
    const merged = this.validation.applyDefaults(config)
    if (!util.isDeepStrictEqual(config, merged)) {
      this.save(merged)
    }
    return merged
  }

  update(cb: (config: Static<Schema>) => Static<Schema>): Static<Schema> {
    const merged = this.validation.applyDefaults(cb(this.load()))
    this.save(merged)
    return merged
  }

  /** Replaces the config with the defaults. The config it replaces is kept as a copy, even one that is not valid. */
  reset(): Static<Schema> {
    this.history?.add(this.filepath)
    const merged = this.validation.applyDefaults({})
    this.save(merged)
    return merged
  }

  /**
   * Replaces the config with that of another file, such as a copy of the history, which must be valid. The config it
   * replaces is kept as a copy, even one that is not valid.
   */
  restore(filepath: string): Static<Schema> {
    const config = this.data.load(filepath)
    if (config === undefined) {
      throw new Error(`There is no config file to restore: ${filepath}`)
    }
    const merged = this.validation.applyDefaults(config)
    this.history?.add(this.filepath)
    this.save(merged)
    return merged
  }

  protected save(config: Static<Schema>): void {
    this.data.save(config)
    // What was just loaded or saved: not read again
    this.history?.add(this.filepath, this.data.text)
  }
}
