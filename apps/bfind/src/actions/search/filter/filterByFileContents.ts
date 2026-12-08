import type { SearchOptions } from '../SearchOptions'
import { escapeRegExp } from 'es-toolkit'
import fs from 'fs-extra'
import { limitAsync } from 'es-toolkit'

export async function filterByFileContents(filepaths: string[], options: SearchOptions): Promise<string[]> {
  const regterms = options.fileSearchTerms?.map((fterm) => {
    return new RegExp(escapeRegExp(fterm), 'i')
  })
  if (!regterms) {
    return filepaths
  }

  const results: string[] = []
  const check = limitAsync(async (fpath: string) => {
    const src = await fs.readFile(fpath, 'utf8').catch(() => {})
    if (!src || !regterms.every((regterm) => regterm.test(src))) {
      return
    }
    if (options.pipe) {
      console.log(fpath)
    } else {
      results.push(fpath)
    }
  }, 10)

  await Promise.all(filepaths.map(check))
  return results
}
