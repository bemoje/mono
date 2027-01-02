import type { ConfigStore } from './types/ConfigStore'
import { describeJsonError } from './internal/describeJsonError'
import { outputFileSync } from './internal/outputFileSync'
import fs from 'node:fs'

const BYTE_ORDER_MARK = /^\uFEFF/

/**
 * A config kept as JSON in a file. A write changes the file only when the content differs from what was last read or
 * written, however the file is formatted: a change that another made to the file since is seen by the next read.
 */
export class JsonFileStore<T> implements ConfigStore<T> {
  // the text of the file as it was last read or written: nothing without a file
  private kept?: string

  constructor(readonly filepath: string) {}

  read(): string | undefined {
    this.kept = fs.existsSync(this.filepath) ? fs.readFileSync(this.filepath, 'utf8') : undefined
    return this.kept
  }

  /** What the JSON says. Throws for text that is no JSON, saying the line and column, and the file when it is its. */
  parse(text: string): unknown {
    const json = withoutByteOrderMark(text)
    try {
      return JSON.parse(json)
    } catch (error) {
      const source = text === this.kept ? this.filepath : 'The text'
      const place = describeJsonError(json, error as SyntaxError)
      throw new Error(`${source} is not JSON ${place}`, { cause: error })
    }
  }

  write(content: T): string {
    if (this.kept !== undefined && isTextOf(this.kept, content)) {
      return this.kept
    }
    const text = `${JSON.stringify(content, null, 2)}\n`
    outputFileSync(this.filepath, text)
    this.kept = text
    return text
  }
}

// an editor may have written it
function withoutByteOrderMark(text: string): string {
  return text.replace(BYTE_ORDER_MARK, '')
}

function isTextOf(text: string, content: unknown): boolean {
  try {
    return JSON.stringify(JSON.parse(withoutByteOrderMark(text))) === JSON.stringify(content)
  } catch {
    return false
  }
}
