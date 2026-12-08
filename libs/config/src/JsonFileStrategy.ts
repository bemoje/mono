import type { ConfigDataStrategy } from './types/ConfigDataStrategy'
import fs from 'fs-extra'

/**
 * Strategy for loading and saving configuration data as JSON files.
 */
export class JsonFileStrategy<T> implements ConfigDataStrategy<T> {
  constructor(readonly filepath: string) {}

  /**
   * The data of the file, or undefined when there is no file. Throws for a file that is not valid JSON, naming the
   * file, so that it is not saved over with defaults.
   */
  load(): T | undefined {
    return fs.existsSync(this.filepath) ? (fs.readJsonSync(this.filepath) as T) : undefined
  }

  save(config: T): void {
    if (fs.existsSync(this.filepath)) {
      try {
        const current = fs.readJsonSync(this.filepath)
        if (JSON.stringify(current) === JSON.stringify(config)) {
          return
        }
      } catch (_) {
        //
      }
    }
    fs.outputFileSync(this.filepath, `${JSON.stringify(config, null, 2)}\n`)
  }
}
