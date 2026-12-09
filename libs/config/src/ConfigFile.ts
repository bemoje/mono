import type { ConfigDataStrategy } from './types/ConfigDataStrategy'
import type { ConfigHistory } from './ConfigHistory'
import type { ConfigValidationStrategy } from './types/ConfigValidationStrategy'
import { JsonFileStrategy } from './JsonFileStrategy'
import { SchemaConfigStrategy } from './SchemaConfigStrategy'
import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Configuration file manager that provides schema validation and file I/O using the Strategy pattern.
 * Ensures that only one instance of ConfigFile exists per file path, and allows for loading and updating configuration data with validation and default values applied.
 * With `history`, every config it loads or saves is kept as a copy, when it differs from the newest one.
 *
 * The schema is saved with the config, as JSON Schema in `schemaFilepath`, which the config names by its `$schema`:
 * an editor that reads it, as VS Code, describes, completes and checks the config as it is written. A config that
 * is loaded or restored is without `$schema`.
 */
export class ConfigFile<Schema extends TSchema> {
  protected static instances = new Map<string, ConfigFile<TSchema>>()
  protected readonly data!: ConfigDataStrategy<Static<Schema>>
  protected readonly validation!: ConfigValidationStrategy<Static<Schema>>

  readonly filepath!: string
  /** where the schema is saved, as JSON Schema: beside the config, `config.json` has `config.schema.json` */
  readonly schemaFilepath!: string
  readonly schema!: Schema
  readonly history?: ConfigHistory

  constructor(schema: Schema, filepath: string, options: { history?: ConfigHistory } = {}) {
    if (ConfigFile.instances.has(filepath)) {
      return ConfigFile.instances.get(filepath) as ConfigFile<Schema>
    } else {
      ConfigFile.instances.set(filepath, this)
    }

    this.schema = schema
    this.filepath = filepath
    this.schemaFilepath = `${filepath.replace(/\.json$/i, '')}.schema.json`
    this.data = new JsonFileStrategy<Static<Schema>>(filepath)
    this.validation = new SchemaConfigStrategy(schema)
    this.history = options.history
  }

  load() {
    // First: also a config that is not valid is written with the schema it has to keep to
    this.saveSchema()
    const config = withoutSchemaKey(this.data.load())
    const merged = this.validation.applyDefaults(config)
    this.save(merged)
    return merged
  }

  update(cb: (config: Static<Schema>) => Static<Schema>) {
    const merged = this.validation.applyDefaults(cb(this.load()))
    this.save(merged)
    return merged
  }

  /** Replaces the config with the defaults. The config it replaces is kept as a copy, even one that is not valid. */
  reset() {
    this.history?.add(this.filepath)
    const merged = this.validation.applyDefaults({})
    this.save(merged)
    return merged
  }

  /**
   * Replaces the config with that of another file, such as a copy of the history, which must be valid. The config it
   * replaces is kept as a copy, even one that is not valid.
   */
  restore(filepath: string) {
    const merged = this.validation.applyDefaults(withoutSchemaKey(fs.readJsonSync(filepath)))
    this.history?.add(this.filepath)
    this.save(merged)
    return merged
  }

  protected save(config: Static<Schema>): void {
    this.saveSchema()
    const $schema = `./${upath.basename(this.schemaFilepath)}`
    this.data.save({ $schema, ...(config as object) } as Static<Schema>)
    this.history?.add(this.filepath)
  }

  /** Saves the schema, when it differs from the one saved: with `$schema` of the config, which it may have. */
  protected saveSchema(): void {
    const properties = {
      $schema: { type: 'string', description: 'The JSON Schema of this file.' },
      ...this.schema.properties,
    }
    const text = `${JSON.stringify({ ...this.schema, properties }, null, 2)}\n`
    if (!fs.existsSync(this.schemaFilepath) || fs.readFileSync(this.schemaFilepath, 'utf8') !== text) {
      fs.outputFileSync(this.schemaFilepath, text)
    }
  }
}

/** The config without `$schema`, which names its schema for an editor and is no setting. */
function withoutSchemaKey<T>(config: T): T {
  if (config === null || typeof config !== 'object' || !('$schema' in config)) {
    return config
  }
  const { $schema: _, ...rest } = config
  return rest as T
}
