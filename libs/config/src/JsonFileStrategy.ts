import type { ConfigDataStrategy } from './types/ConfigDataStrategy'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Strategy for loading and saving configuration data as JSON files. The file is read once when it is loaded: a save
 * after it writes only data that differs from what was read, without another look at the file.
 *
 * With a JSON Schema of the data, that schema is saved beside the file, and the file names it by its `'$schema'`
 * property: an editor that reads it, as VS Code, describes, completes and checks the file as it is written. What is
 * loaded is then without that property.
 */
export class JsonFileStrategy<T> implements ConfigDataStrategy<T> {
  /** where the schema is saved: beside the file, with the extension `'.schema.json'` */
  readonly schemaFilepath: string
  /** the content of the file as it was last loaded or saved: nothing when there was no file */
  text?: string
  /** the data of that content as JSON without whitespace, which a save compares with: nothing when not valid JSON */
  protected json?: string
  protected isSchemaSaved = false

  constructor(
    readonly filepath: string,
    readonly schema?: Readonly<Record<string, unknown>>
  ) {
    this.schemaFilepath = `${filepath.replace(/\.json$/i, '')}.schema.json`
  }

  /**
   * The data of the file, or of another file of the kind, or undefined when there is no file. Throws for a file that
   * is not valid JSON, naming the file, so that it is not saved over with defaults.
   */
  load(filepath: string = this.filepath): T | undefined {
    // First: also a file that is not valid is edited with the schema it has to
    // keep to
    this.saveSchema()
    const isOwn = filepath === this.filepath
    const text = fs.existsSync(filepath) ? fs.readFileSync(filepath, 'utf8') : undefined
    if (isOwn) {
      this.text = text
      this.json = undefined
    }
    if (text === undefined) {
      return undefined
    }
    let data: unknown
    try {
      // Without a byte order mark, which an editor may have written
      data = JSON.parse(text.charCodeAt(0) === 0xfe_ff ? text.slice(1) : text)
    } catch (error) {
      throw new Error(`${filepath}: ${(error as Error).message}`, { cause: error })
    }
    if (isOwn) {
      this.json = JSON.stringify(data)
    }
    if (this.schema && data && typeof data === 'object' && '$schema' in data) {
      const { $schema: _, ...rest } = data
      return rest as T
    }
    return data as T
  }

  /** Writes the data, unless the file had the same data when it was last loaded or saved, however it is formatted. */
  save(config: T): void {
    // The schema is looked at when the file is loaded
    if (!this.isSchemaSaved) {
      this.saveSchema()
    }
    const data = this.schema ? { $schema: `./${upath.basename(this.schemaFilepath)}`, ...config } : config
    const json = JSON.stringify(data)
    if (json === this.json) {
      return
    }
    this.text = `${JSON.stringify(data, null, 2)}\n`
    this.json = json
    fs.outputFileSync(this.filepath, this.text)
  }

  /**
   * Saves the schema, when it differs from the one saved: with the `'$schema'` property of the file, which it may have.
   */
  protected saveSchema(): void {
    this.isSchemaSaved = true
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
