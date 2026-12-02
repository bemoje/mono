import type { LibExportTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import pathe from 'pathe'

/**
 * The list of a lib's exports for its README: each one a link to the file that declares it, with its TSDoc summary
 * ('?' when it has none).
 *
 * @param libPath - The path of the lib from the repo root, e.g. 'libs/string'.
 * @param exports - The exports of that lib (`checkLibsTsDoc`).
 */
export function renderLibExportLines(libPath: string, exports: LibExportTsDoc[]): string[] {
  return exports.map(
    ({ name, filepath, summary }) => `- [**${name}**](./${pathe.relative(libPath, filepath)}): ${summary ?? '?'}`
  )
}
