import fs from 'fs-extra'
import util from 'node:util'

/**
 * The value of a key in a .env file, as node reads the file (`util.parseEnv`): without its quotes, and of the last line
 * for the key. Undefined when the file or the key is not there, or the value is empty.
 */
export function readEnvFileValue(filepath: string, key: string): string | undefined {
  return fs.existsSync(filepath) ? util.parseEnv(fs.readFileSync(filepath, 'utf8'))[key] || undefined : undefined
}
