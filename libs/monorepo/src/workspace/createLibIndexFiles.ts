import { NOT_PUBLISHED_PREFIXES } from '../internal/NOT_PUBLISHED_PREFIXES'
import type { Workspace } from './Workspace'
import fs from 'fs-extra'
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
}

// What the index leaves out: a file with one of these names as its semantic extname prefix, and a folder with one of
// them as its name. The names are those of what no build publishes, and more, so they differ from those prefixes: what
// is internal to the lib (an internal/ folder, a types.internal.ts file), old code, and example, the singular of
// examples. The folders are left out with the same names.
const LEFT_OUT = new RegExp(`[./](${[...NOT_PUBLISHED_PREFIXES, 'internal', 'old', 'example'].join('|')})[./]`)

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
 * Left out are tests and the other files with a semantic extname prefix (`.test.`, `.examples.`, `.temp.` etc.), and
 * the files in a folder named `internal`, `test`, `old` or `examples`. A folder with an index.ts of its own is
 * exported as that folder. A file that exports nothing is not in the index (`export *` from it would only run it),
 * but it is in the `exports`, which leaves a way to load it by itself.
 */
export function createLibIndexFiles(workspace: Workspace): LibIndexFiles {
  // The paths are from the lib's folder, as the exports of its package.json are: 'src/...'
  const src = upath.relative(workspace.path, getWorkspaceSrcDirpath(workspace))
  const index = `${src}/index.ts`
  const filepaths = globSync(`${src}/**/*.ts`, { cwd: workspace.path, posix: true })
    .filter((filepath) => filepath !== index)
    .filter((filepath) => !LEFT_OUT.test(filepath))
    .sort()

  // A folder with an index.ts of its own is exported as a whole, through that index
  const folders = filepaths
    .filter((filepath) => filepath.endsWith('/index.ts'))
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

  return {
    indexTs: [...indexLines, ''].join('\n'),
    indexTestTs: INDEX_TEST_TS,
    exports: {
      '.': `./${index}`,
      ...Object.fromEntries([
        ...folders.map((folder) => [`./${upath.basename(folder)}`, `./${folder}/index.ts`]),
        ...files.map((file) => [`./${upath.basename(file)}`, `./${file}.ts`]),
      ]),
    },
  }
}
