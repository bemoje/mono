import type { ConfigHistory } from './types/ConfigHistory'
import type { ConfigHistoryEntry } from './types/ConfigHistoryEntry'
import fs from 'node:fs'
import { outputFileSync } from './internal/outputFileSync'
import upath from 'upath'

// when it was taken, then which of that second, from the second one on
const NAME = /^(\d{4}-\d\d-\d\d)_(\d\d)-(\d\d)-(\d\d)(?:_(\d+))?$/

type Copy = { id: string; date: Date; nth: number }

/**
 * Earlier configs as files in a directory, each named by the local time it was taken, as `'2026-12-09_19-30-02.json'`.
 * Only the newest are kept. Other files in the directory are left alone.
 */
export class DirectoryHistory implements ConfigHistory {
  /** how many are kept */
  readonly max: number
  /** of its files, with the dot */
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
    outputFileSync(this.filepathOf(this.nameFor(date)), text)
    for (const old of this.entries().slice(this.max)) {
      fs.rmSync(this.filepathOf(old.id), { recursive: true, force: true })
    }
  }

  entries(): ConfigHistoryEntry[] {
    return this.copies().map(({ id, date }) => {
      const read = () => {
        return fs.readFileSync(this.filepathOf(id), 'utf8')
      }
      return { id, date, read }
    })
  }

  // newest first
  private copies(): Copy[] {
    const found = fs.existsSync(this.dirpath) ? fs.readdirSync(this.dirpath, { withFileTypes: true }) : []
    return found
      .flatMap((file) => {
        return file.isDirectory() ? [] : (copyOf(file.name, this.extension) ?? [])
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

function copyOf(name: string, extension: string): Copy | undefined {
  const match = name.endsWith(extension) && NAME.exec(name.slice(0, name.length - extension.length))
  if (!match) {
    return undefined
  }
  const [, day, hour, minute, second, nth = '1'] = match
  const date = new Date(`${day}T${hour}:${minute}:${second}`)
  return Number.isNaN(date.getTime()) ? undefined : { id: name, date, nth: Number(nth) }
}

function stampOf(date: Date): string {
  const pad = (n: number) => {
    return String(n).padStart(2, '0')
  }
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${day}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
}
