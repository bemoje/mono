import type { ConfigDataStrategy } from './types/ConfigDataStrategy'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Strategy for loading and saving configuration data as JSON files.
 *
 * With `schema`, a JSON Schema of the data, the schema is saved beside the file, in `schemaFilepath`, and the file
 * names it by its `$schema`: an editor that reads it, as VS Code, describes, completes and checks the file as it is
 * written. What is loaded is then without `$schema`.
 */
export class JsonFileStrategy<T> implements ConfigDataStrategy<T> {
  /** where `schema` is saved: `config.json` has `config.schema.json` beside it */
  readonly schemaFilepath: string

  constructor(
    readonly filepath: string,
    readonly schema?: Record<string, unknown>
  ) {
    this.schemaFilepath = `${filepath.replace(/\.json$/i, '')}.schema.json`
  }

  /**
   * The data of the file, or of another file of the kind, or undefined when there is no file. Throws for a file that
   * is not valid JSON, naming the file, so that it is not saved over with defaults.
   */
  load(filepath = this.filepath): T | undefined {
    // First: also a file that is not valid is edited with the schema it has to keep to
    this.saveSchema()
    if (!fs.existsSync(filepath)) {
      return undefined
    }
    const data = fs.readJsonSync(filepath)
    if (this.schema && data && typeof data === 'object' && '$schema' in data) {
      const { $schema: _, ...rest } = data
      return rest as T
    }
    return data as T
  }

  save(config: T): void {
    this.saveSchema()
    const data = this.schema ? { $schema: `./${upath.basename(this.schemaFilepath)}`, ...config } : config
    if (fs.existsSync(this.filepath)) {
      try {
        const current = fs.readJsonSync(this.filepath)
        if (JSON.stringify(current) === JSON.stringify(data)) {
          return
        }
      } catch (_) {
        //
      }
    }
    fs.outputFileSync(this.filepath, `${JSON.stringify(data, null, 2)}\n`)
  }

  /** Saves the schema, when it differs from the one saved: with `$schema` of the file, which it may have. */
  protected saveSchema(): void {
    if (!this.schema) {
      return
    }
    const properties = {
      $schema: { type: 'string', description: 'The JSON Schema of this file.' },
      ...(this.schema.properties as object | undefined),
    }
    const text = `${JSON.stringify({ ...this.schema, properties }, null, 2)}\n`
    if (!fs.existsSync(this.schemaFilepath) || fs.readFileSync(this.schemaFilepath, 'utf8') !== text) {
      fs.outputFileSync(this.schemaFilepath, text)
    }
  }
}
