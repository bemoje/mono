import type { LibExportTsDoc } from './LibExportTsDoc'
import upath from 'upath'

/**
 * The list of a lib's exports for its README, the types in a list of their own below the others: each one a link to its
 * file, with its TSDoc summary ('?' when it has none).
 *
 * @param libPath - The path of the lib from the repo root, e.g. 'libs/string'.
 * @param exports - The exports of that lib (`getLibsExportsTsDoc`).
 */
export function renderLibExportLines(libPath: string, exports: readonly LibExportTsDoc[]): string[] {
  const lineOf = ({ name, filepath, summary }: LibExportTsDoc) => {
    return `- [**${name}**](./${upath.relative(libPath, filepath)}): ${summary ?? '?'}`
  }
  const values = exports.filter(({ isTypeOnly }) => {
    return !isTypeOnly
  })
  const types = exports.filter(({ isTypeOnly }) => {
    return isTypeOnly
  })
  return [...values.map(lineOf), ...(types.length ? ['', 'Types:', '', ...types.map(lineOf)] : [])]
}
