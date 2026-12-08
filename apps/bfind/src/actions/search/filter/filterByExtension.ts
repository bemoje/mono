import type { SearchOptions } from '../SearchOptions'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import upath from 'upath'

export function filterByExtension(results: string[], options: SearchOptions): string[] {
  const exts = options.extensions?.map(normalizeFileExtension)
  if (!exts) {
    return results
  }
  return results.filter((fpath) => {
    return exts.includes(normalizeFileExtension(upath.extname(fpath)))
  })
}
