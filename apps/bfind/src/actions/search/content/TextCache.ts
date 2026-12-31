import { toError } from '@bemoje/fn/toError'
import fs from 'node:fs/promises'
import { isBinary } from 'istextorbinary'
import upath from 'upath'

const BYTES_PER_MB = 1024 * 1024

// Characters, which is up to twice as many bytes. Over it, the texts of the
// files read first are forgotten, and read again when a search asks for them
const MAX_KEPT_CHARS = 250_000_000

// A file with a zero byte among this many of its first ones is taken for one
// that is no text
const BYTES_LOOKED_AT_FOR_TEXT = 8000

// Of a file over 2 GiB, and of a text longer than a string can be
const TOO_LARGE_CODES: ReadonlySet<string | undefined> = new Set(['ERR_FS_FILE_TOO_LARGE', 'ERR_STRING_TOO_LONG'])

// No part of the text, as to an editor: `^` matches after it, with no column
const BYTE_ORDER_MARK = /^\uFEFF/

/**
 * The texts of the files read, and the files that are not searched: too large, binary or unreadable. When too much
 * is kept, the texts of the files read first are forgotten.
 */
export class TextCache {
  private readonly maxBytes: number
  // In the order the files were read
  private readonly textByPath = new Map<string, string>()
  private keptChars = 0
  private readonly unsearchable = new Set<string>()

  constructor(maxMB: number) {
    this.maxBytes = maxMB * BYTES_PER_MB
  }

  /** The text of a file that was read and is not forgotten. */
  textOf(fspath: string): string | undefined {
    return this.textByPath.get(fspath)
  }

  /** Whether a file was read and found to be one that is not searched. */
  isUnsearchable(fspath: string): boolean {
    return this.unsearchable.has(fspath)
  }

  /** The text of a file, which is read unless it is kept, and then kept. Null for a file that is not searched. */
  async read(fspath: string): Promise<string | null> {
    return this.unsearchable.has(fspath)
      ? null
      : (this.textByPath.get(fspath) ?? this.keep(fspath, await this.readFile(fspath)))
  }

  private keep(fspath: string, text: string | null): string | null {
    if (text === null) {
      this.unsearchable.add(fspath)
      return null
    }
    // A file is read twice when a search that was stopped is still reading it
    // as the next one asks for it
    const replacedChars = this.textByPath.get(fspath)?.length ?? 0
    this.textByPath.set(fspath, text)
    this.keptChars += text.length - replacedChars
    this.forgetOldest()
    return text
  }

  private forgetOldest(): void {
    for (const [oldest, oldestText] of this.textByPath) {
      if (this.keptChars <= MAX_KEPT_CHARS) {
        return
      }
      this.textByPath.delete(oldest)
      this.keptChars -= oldestText.length
    }
  }

  private async readFile(fspath: string): Promise<string | null> {
    try {
      // An extension known to be binary is not read; one that is not known is
      const isKnownBinary = isBinary(upath.basename(fspath))
      if (isKnownBinary || (await fs.stat(fspath)).size > this.maxBytes) {
        return null
      }
      const buffer = await fs.readFile(fspath)
      const hasZeroByte = buffer.subarray(0, BYTES_LOOKED_AT_FOR_TEXT).includes(0)
      return hasZeroByte ? null : buffer.toString('utf8').replace(BYTE_ORDER_MARK, '')
    } catch (error) {
      const failure = toError(error)
      if (!isOfTheFile(failure)) {
        throw failure
      }
      return null
    }
  }
}

// Whatever the system says of one file does not end the search of the others:
// it is gone, locked, a directory, on a bad disk, or larger than node reads
function isOfTheFile(error: NodeJS.ErrnoException): boolean {
  return 'syscall' in error || TOO_LARGE_CODES.has(error.code)
}
