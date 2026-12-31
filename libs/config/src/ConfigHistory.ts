import fs from 'fs-extra'
import upath from 'upath'

/**
 * Copies of a config file in a directory, each named by the local time it was taken, as `'2026-12-09_19-30-02'` with
 * the extension of the file. Only the newest are kept.
 */
export class ConfigHistory {
  constructor(
    readonly dirpath: string,
    /** How many copies are kept. */
    readonly max: number = 100
  ) {}

  /** The paths of the copies, newest first. */
  filepaths(): string[] {
    if (!fs.existsSync(this.dirpath)) {
      return []
    }
    // By a key of one length, with no space, which sorts as text: when it was
    // taken, then which of that second
    const keyed = fs.readdirSync(this.dirpath).map((name) => {
      const { taken, nth } = order(name)
      return `${taken}_${String(nth).padStart(6, '0')} ${name}`
    })
    return keyed
      .sort()
      .reverse()
      .map((key) => {
        return upath.join(this.dirpath, key.slice(key.indexOf(' ') + 1))
      })
  }

  /**
   * Copies the file, unless it does not exist or the newest copy has the same content. Returns the path of the copy,
   * if one was made. With `content`, what the file is known to hold, the file is not read.
   */
  add(filepath: string, content?: string): string | undefined {
    if (content === undefined) {
      if (!fs.existsSync(filepath)) {
        return
      }
      content = fs.readFileSync(filepath, 'utf8')
    }
    const [newest] = this.filepaths()
    if (newest && fs.readFileSync(newest, 'utf8') === content) {
      return
    }
    const copy = this.nameCopy(upath.extname(filepath))
    fs.outputFileSync(copy, content)
    for (const old of this.filepaths().slice(this.max)) {
      fs.removeSync(old)
    }
    return copy
  }

  /** A path for a copy taken now: one more in the same second gets `'_2'`, `'_3'` and so on. */
  protected nameCopy(ext: string): string {
    const d = new Date()
    const pad = (n: number) => {
      return String(n).padStart(2, '0')
    }
    const taken = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`
    const nth = Math.max(
      0,
      ...this.filepaths()
        .map((filepath) => {
          return order(upath.basename(filepath))
        })
        .filter((o) => {
          return o.taken === taken
        })
        .map((o) => {
          return o.nth
        })
    )
    return upath.join(this.dirpath, `${taken}${nth ? `_${nth + 1}` : ''}${ext}`)
  }
}

// When a copy was taken, from its name, and which of that second it is, from 1.
function order(name: string): { taken: string; nth: number } {
  const nth = /^.{19}_(\d+)\./.exec(name)?.[1]
  return { taken: name.slice(0, 19), nth: nth ? Number(nth) : 1 }
}
