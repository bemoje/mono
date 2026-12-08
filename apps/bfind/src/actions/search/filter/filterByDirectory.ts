import type { SearchOptions } from '../SearchOptions'
import path from 'node:path'

export function filterByDirectory(results: string[], options: SearchOptions): string[] {
  const dir = path.resolve(options.dir || process.cwd())
  return results.filter((fpath) => {
    return path.normalize(fpath).startsWith(dir)
  })
}
