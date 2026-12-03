import type { ConfigProblem } from './ConfigProblem'
import { NOT_PUBLISHED_PREFIXES } from '../internal/NOT_PUBLISHED_PREFIXES'
import type { Workspace } from './Workspace'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import fs from 'fs-extra'
import { getWorkspacePackageJsonPath } from './getWorkspacePackageJsonPath'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'
import { globSync } from 'glob'
import upath from 'upath'

/** What `createLibIndexFiles` returns. */
export interface LibIndexFiles {
  /**
   * The content of src/index.ts: an `export *` of every file of the lib that exports something, or `export {}` when
   * no file does.
   */
  indexTs: string
  /** The content of src/index.test.ts: a test that every export of the index loads. */
  indexTestTs: string
  /** The `exports` of the lib's package.json: the index, and each file of the lib by its own name. */
  exports: Record<string, string>
  /**
   * Each entry of the `exports` that more than one file or folder has the name of: it stands for the last of them
   * only, so the others cannot be loaded by themselves. `fix-index-ts` fails for them.
   */
  problems: ConfigProblem[]
}

// What the index leaves out: a file with one of these names as its semantic extname prefix, and a folder with one of
// them as its name: those of what no build publishes, and what is internal to the lib (an internal/ folder, a
// types.internal.ts file).
const LEFT_OUT = new RegExp(`[./](${[...NOT_PUBLISHED_PREFIXES, 'internal'].join('|')})[./]`)

const INDEX_TEST_TS = [
  `import * as EXPORTS from './index'`,
  `import { describe } from 'vitest'`,
  `import { expect } from 'vitest'`,
  `import { it } from 'vitest'`,
  ``,
  `describe('index.ts', () => {`,
  `  it('should load modules', () => {`,
  `    for (const [key, value] of Object.entries(EXPORTS)) {`,
  `      expect(key).toBeTypeOf('string')`,
  `      expect(value).not.toBeUndefined()`,
  `    }`,
  `  })`,
  `})`,
  ``,
].join('\n')

/**
 * Computes the barrel file of a lib (src/index.ts), its test, and the `exports` of its package.json, from the files
 * in its src folder. Nothing is written.
 *
 * Left out are tests and the other files with a semantic extname prefix (`.test.`, `.example.`, `.temp.` etc.), and
 * the files in a folder named as one of those prefixes or `internal`. A folder with an index.ts of its own is
 * exported as that folder. A file that exports nothing is not in the index (`export *` from it would only run it),
 * but it is in the `exports`, which leaves a way to load it by itself. An entry of the `exports` is the name of a file
 * without its folders ('@bemoje/object/entriesOf'), so two files of the same name are one entry: a problem.
 */
export function createLibIndexFiles(workspace: Workspace): LibIndexFiles {
  // The paths are from the lib's folder, as the exports of its package.json are: 'src/...'
  const src = upath.relative(workspace.path, getWorkspaceSrcDirpath(workspace))
  const index = `${src}/${WorkspaceEntryFile.lib}`
  const filepaths = globSync(`${src}/**/*.ts`, { cwd: workspace.path, posix: true })
    .filter((filepath) => filepath !== index)
    .filter((filepath) => !LEFT_OUT.test(filepath))
    .sort()

  // A folder with an index.ts of its own is exported as a whole, through that index
  const folders = filepaths
    .filter((filepath) => filepath.endsWith(`/${WorkspaceEntryFile.lib}`))
    .map((filepath) => upath.dirname(filepath))
  // The files by their path without the extension, sorted as such
  const files = filepaths
    .filter((filepath) => !folders.some((folder) => filepath.startsWith(`${folder}/`)))
    .map((filepath) => filepath.replace(/\.ts$/, ''))
    .sort()
  const exportsSomething = (file: string) =>
    /^\s*export\b/m.test(fs.readFileSync(upath.join(workspace.path, `${file}.ts`), 'utf8'))

  const exported = [...folders, ...files.filter(exportsSomething)]
  // With nothing to export, the index is still a module: an empty file is not one (its test cannot import it), and
  // fix-empty-files would delete it
  const indexLines = exported.length
    ? exported.map((file) => `export * from '.${file.slice(src.length)}'`)
    : ['export {}']

  // Each entry of the exports with the file it is: a folder by its index, a file by itself
  const entries = [
    ...folders.map((folder) => [`./${upath.basename(folder)}`, `${folder}/${WorkspaceEntryFile.lib}`]),
    ...files.map((file) => [`./${upath.basename(file)}`, `${file}.ts`]),
  ]
  const packageJson = getWorkspacePackageJsonPath(workspace, 'root')
  const problems = [...Map.groupBy(entries, ([entry]) => entry)]
    .filter(([, same]) => same.length > 1)
    .map(([entry, same]) => {
      return {
        file: packageJson,
        key: `exports["${entry}"]`,
        message: `${packageJson}: exports: "${entry}" is the name of ${same.length} files (${same
          .map(([, file]) => file)
          .join(', ')}), and stands for the last of them only. Give each file of a lib a name of its own.`,
      }
    })

  return {
    indexTs: [...indexLines, ''].join('\n'),
    indexTestTs: INDEX_TEST_TS,
    exports: {
      '.': `./src/index.ts`,
      ...Object.fromEntries(entries.map(([entry, file]) => [entry, `./${file}`])),
    },
    problems,
  }
}
