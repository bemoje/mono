import type { History } from './types/History'
import type { HistoryEntry } from './types/HistoryEntry'
import fs from 'fs-extra'
import upath from 'upath'

// when it was taken, then which of that second, from the second one on
const NAME = /^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)-(\d\d)(?:_(\d+))?(?=\.|$)/

type Copy = { id: string; date: Date; nth: number }

/**
 * Earlier configs as files in a directory, each named by the local time it was taken, as `'2026-12-09_19-30-02.json'`.
 * Only the newest are kept. Other files in the directory are left alone.
 */
export class ConfigHistory implements History {
  /** how many are kept */
  readonly max: number
  /** of the files it writes, with the dot */
  readonly extension: string

  constructor(
    readonly dirpath: string,
    { max = 100, extension = '.json' }: { max?: number; extension?: string } = {}
  ) {
    this.max = max
    this.extension = extension
  }

  add(text: string, date: Date): void {
    if (this.entries()[0]?.read() === text) {
      return
    }
    fs.outputFileSync(this.filepathOf(this.nameFor(date)), text)
    for (const old of this.entries().slice(this.max)) {
      fs.removeSync(this.filepathOf(old.id))
    }
  }

  entries(): HistoryEntry[] {
    return this.copies().map(({ id, date }) => {
      const read = () => {
        return fs.readFileSync(this.filepathOf(id), 'utf8')
      }
      return { id, date, read }
    })
  }

  // newest first
  private copies(): Copy[] {
    const names = fs.existsSync(this.dirpath) ? fs.readdirSync(this.dirpath) : []
    return names
      .flatMap((name) => {
        return copyOf(name) ?? []
      })
      .sort((a, b) => {
        return b.date.getTime() - a.date.getTime() || b.nth - a.nth
      })
  }

  // one more in the same second gets '_2', '_3' and so on
  private nameFor(date: Date): string {
    const stamp = stampOf(date)
    const taken = this.copies().filter((copy) => {
      return stampOf(copy.date) === stamp
    })
    const last = Math.max(
      0,
      ...taken.map((copy) => {
        return copy.nth
      })
    )
    return `${stamp}${last ? `_${last + 1}` : ''}${this.extension}`
  }

  private filepathOf(name: string): string {
    return upath.join(this.dirpath, name)
  }
}

function copyOf(name: string): Copy | undefined {
  const match = NAME.exec(name)
  if (!match) {
    return undefined
  }
  const [, year, month, day, hour, minute, second, nth = '1'] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))
  return { id: name, date, nth: Number(nth) }
}

function stampOf(date: Date): string {
  const pad = (n: number) => {
    return String(n).padStart(2, '0')
  }
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${day}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
}
