import fs from 'fs-extra'
import { getLibsExports } from '../workspace/getLibsExports'
import { getNamedExportTsDocSummary } from './getNamedExportTsDocSummary'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { getWorkspaceSourceFiles } from '../workspace/getWorkspaceSourceFiles'
import pathe from 'pathe'

/** An export of a lib, as `checkLibsTsDoc` sees it. */
export interface LibExportTsDoc {
  /** The directory name of the lib, e.g. 'string'. */
  lib: string
  /** The name it is exported by. */
  name: string
  /** The file that declares it, as a path from the repo root. */
  filepath: string
  /** Whether that file is named after it (`<name>.ts`). */
  hasOwnFile: boolean
  /** Its TSDoc summary, or undefined when it has none. */
  summary: string | undefined
}

/** What `checkLibsTsDoc` returns. */
export interface LibsTsDocCheck {
  /** Every export of every lib that is there when the code runs, by lib and then by name. */
  exports: LibExportTsDoc[]
  /** The files of the exports that have a file of their own and no TSDoc summary, sorted. */
  notDocumented: string[]
  /**
   * The exports that have no file of their own, as `<lib path> => <name>.ts`, sorted. An export that is declared in a
   * file with the comment `// @ignore missing-tsdoc-files` is not among them.
   */
  notInDedicatedFile: string[]
}

/**
 * Checks the TSDoc of the libs: every export that is there when the code runs (`getLibsExports`) has to be declared in
 * a file named after it, and has to have a TSDoc summary there.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function checkLibsTsDoc(root: string = getRepoRootDirpath()): LibsTsDocCheck {
  const codeOf = new Map<string, string>()
  const read = (filepath: string) => {
    if (!codeOf.has(filepath)) {
      codeOf.set(filepath, fs.readFileSync(filepath, 'utf8'))
    }
    return codeOf.get(filepath)!
  }

  const exports = [...getLibsExports(root)].flatMap(([lib, libExports]) =>
    libExports.map(({ name, filepath: declaredIn, workspace }) => {
      // Its own file: the one that declares it, or one of the lib that re-exports it (`export { x } from 'pkg'`)
      const ownFiles = getWorkspaceSourceFiles(workspace).filter((file) => pathe.basename(file) === `${name}.ts`)
      const ownFile = ownFiles.find((file) => file === declaredIn) ?? ownFiles[0]
      const filepath = ownFile ?? declaredIn
      return {
        lib,
        libPath: workspace.relativePath,
        name,
        filepath: pathe.relative(root, filepath),
        hasOwnFile: !!ownFile,
        summary: getNamedExportTsDocSummary(name, read(filepath)) || undefined,
        ignored: read(filepath).includes('// @ignore missing-tsdoc-files'),
      }
    })
  )

  return {
    exports: exports.map(({ ignored: _, libPath: __, ...exported }) => exported),
    notDocumented: exports
      .filter((exported) => exported.hasOwnFile && !exported.summary)
      .map((exported) => exported.filepath)
      .sort(),
    notInDedicatedFile: exports
      .filter((exported) => !exported.hasOwnFile && !exported.ignored)
      .map((exported) => `${exported.libPath} => ${exported.name}.ts`)
      .sort(),
  }
}
