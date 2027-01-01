import type { JsonFileStore } from './JsonFileStore'
import type { ConfigStore } from './types/ConfigStore'
import fs from 'node:fs'
import { outputFileSync } from './internal/outputFileSync'
import upath from 'upath'

/**
 * A config file with its JSON Schema saved beside it, which the file names by its `'$schema'` property: an editor that
 * reads it, as VS Code, describes, completes and checks the file as it is written. What is parsed is without that
 * property.
 */
export class JsonFileStoreWithSchema<T> implements ConfigStore<T> {
  /** where the schema is saved: beside the file, with the extension `'.schema.json'` */
  readonly schemaFilepath: string
  private isSchemaSaved = false

  constructor(
    readonly store: JsonFileStore<T>,
    readonly jsonSchema: Readonly<Record<string, unknown>>
  ) {
    this.schemaFilepath = `${store.filepath.replace(/\.json$/i, '')}.schema.json`
  }

  read(): string | undefined {
    const text = this.store.read()
    if (text !== undefined) {
      // Also for a file that is not valid: it is edited with the schema it has
      // to keep to
      this.saveSchema()
    }
    return text
  }

  parse(text: string): unknown {
    const content = this.store.parse(text)
    if (content && typeof content === 'object' && '$schema' in content) {
      const { $schema: _, ...rest } = content
      return rest
    }
    return content
  }

  write(content: T): string {
    if (!this.isSchemaSaved) {
      this.saveSchema()
    }
    // Only an object can name its schema
    return !content || typeof content !== 'object' || Array.isArray(content)
      ? this.store.write(content)
      : this.store.write({ $schema: `./${upath.basename(this.schemaFilepath)}`, ...content })
  }

  // When it differs from the one saved: with the '$schema' property of the
  // file, which it may have
  private saveSchema(): void {
    this.isSchemaSaved = true
    const properties = {
      $schema: { type: 'string', description: 'The JSON Schema of this file.' },
      ...(this.jsonSchema.properties as object | undefined),
    }
    const text = `${JSON.stringify({ ...this.jsonSchema, properties }, null, 2)}\n`
    if (!fs.existsSync(this.schemaFilepath) || fs.readFileSync(this.schemaFilepath, 'utf8') !== text) {
      outputFileSync(this.schemaFilepath, text)
    }
  }
}
