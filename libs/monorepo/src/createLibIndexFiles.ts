import type { ConfigProblem } from './types/ConfigProblem'
import type { LibIndexFiles } from './types/LibIndexFiles'
import { NOT_PUBLISHED_PREFIXES } from './internal/NOT_PUBLISHED_PREFIXES'
import type { Workspace } from './Workspace'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import { WorkspaceFolder } from './WorkspaceFolder'
import fs from 'fs-extra'
import { hasExtnamePrefix } from './hasExtnamePrefix'
import { readTopLevelExports } from './internal/readTopLevelExports'
import upath from 'upath'

// The two folders of a lib whose files are its exports, from its src folder, each with what its files export
const FOLDERS = [
  { folder: '', kind: 'value' },
  { folder: 'types/', kind: 'type' },
] as const

// Where each kind of export goes, for a problem to say
const FOLDER_OF = { value: `${WorkspaceFolder.src}/`, type: `${WorkspaceFolder.src}/types/` } as const

const INDEX_TEST_TS = [
  `import * as EXPORTS from '../index'`,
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
 * Computes the barrel file of a lib (src/index.ts), its test (src/tests/index.test.ts), and the `exports` of its
 * package.json, from the files of its src folder. Nothing is written.
 *
 * The exports of a lib are the files directly in src/ and directly in src/types/, and nothing else: what is in any
 * other folder of src/ is internal to the lib. Each such file exports one name, the name of the file: a value
 * (function, class, const, enum) in src/, a type (interface, type alias) in src/types/. It may also be the default
 * export of the file (`export default foo`), which is no other name. Left out are index.ts itself, and the files that
 * no build publishes, with a semantic extname prefix (`.test.`, `.example.`, `.temp.` etc.).
 *
 * The index re-exports each file by its own name, and nothing else of it, so that no other name of a file can get out
 * of the lib: `export { foo } from './foo'`, or `export type { Foo } from './types/Foo'` for a name the file exports
 * as a type only. That kind is what the file exports, and not its folder, so that the index of a lib with a misplaced
 * file still loads. A file that breaks the rule is a problem; it is still in the index when it exports its own name,
 * and is not when it does not, as there is nothing to name. Every file is in the `exports`.
 */
export function createLibIndexFiles(workspace: Workspace): LibIndexFiles {
  const srcDir = workspace.srcDir
  // Each file by its path from the src folder, without the extension, sorted in each folder
  const files = FOLDERS.flatMap(({ folder, kind }) => {
    const dirpath = upath.join(srcDir, folder)
    const names = fs.existsSync(workspace.absolute(dirpath))
      ? fs
          .readdirSync(workspace.absolute(dirpath), { withFileTypes: true })
          .filter((entry) => {
            return entry.isFile() && entry.name.endsWith('.ts')
          })
          .map((entry) => {
            return entry.name
          })
          .filter((name) => {
            return name !== WorkspaceEntryFile.lib && !hasExtnamePrefix(name, NOT_PUBLISHED_PREFIXES)
          })
          .map((basename) => {
            return basename.slice(0, -'.ts'.length)
          })
          .sort()
      : []
    return names.map((name) => {
      const basename = `${name}.ts`
      return {
        name,
        kind,
        path: `${folder}${name}`,
        fromRoot: `${srcDir}/${folder}${basename}`,
        exported: readTopLevelExports(fs.readFileSync(workspace.absolute(upath.join(dirpath, basename)), 'utf8')),
      }
    })
  })

  const problems: ConfigProblem[] = []
  for (const { name, kind, fromRoot, exported } of files) {
    const { names, hasDefault, defaultOf, hasExportStar } = exported
    // A default export is the one export too when it is of the name the file exports, and anything else when not
    const otherDefault = hasDefault && !(defaultOf === name && names.has(name))
    if (names.size !== 1 || !names.has(name) || otherDefault || hasExportStar) {
      const found = [
        ...names.keys(),
        ...(otherDefault ? ['export default'] : []),
        ...(hasExportStar ? ['export * from'] : []),
      ]
      problems.push({
        file: fromRoot,
        key: 'export',
        message: `${fromRoot}: a file in ${FOLDER_OF[kind]} is one export of the lib: a ${kind} named as the file (${name}), which may also be its default export, and nothing else. It exports: ${found.join(', ') || 'nothing'}. Export ${name} only, or move the file into a folder of ${FOLDER_OF.value} other than types/, where it is internal to the lib.`,
      })
    } else if (names.get(name) !== kind) {
      // Its one export is of the other kind
      const is = kind === 'value' ? 'type' : 'value'
      problems.push({
        file: fromRoot,
        key: 'export',
        message: `${fromRoot}: ${name} is a ${is}, and a ${is} of a lib goes in ${FOLDER_OF[is]}. Move the file there.`,
      })
    }
  }

  // An entry of the exports is the name of a file without its folder: a name in both folders is one entry
  const packageJson = workspace.packageJsonPath
  for (const [name, same] of Map.groupBy(files, (file) => {
    return file.name
  })) {
    if (same.length > 1) {
      const [value, type] = same.map((file) => {
        return file.fromRoot
      })
      problems.push({
        file: packageJson,
        key: `exports["./${name}"]`,
        message: `${packageJson}: exports: "./${name}" is the name of two files, ${value} and ${type}, and stands for the last of them only. Give each file of a lib a name of its own.`,
      })
    }
  }

  // Each file by its own name, and nothing else of it: of the kind the file exports it as, and not of its folder, so
  // that the index of a lib with a misplaced file still loads (a type needs `export type` with isolatedModules)
  const indexLines = files.flatMap(({ name, path, exported }) => {
    const kind = exported.names.get(name)
    if (!kind) {
      return []
    }
    return [`export ${kind === 'type' ? 'type ' : ''}{ ${name} } from './${path}'`]
  })
  // With nothing to export, the index is still a module: an empty file is not one (its test cannot import it), and
  // the task empty-files would delete it
  if (!indexLines.length) {
    indexLines.push('export {}')
  }

  return {
    indexTs: [...indexLines, ''].join('\n'),
    indexTestTs: INDEX_TEST_TS,
    exports: {
      '.': `./${WorkspaceFolder.src}/${WorkspaceEntryFile.lib}`,
      ...Object.fromEntries(
        files.map((file) => {
          return [`./${file.name}`, `./${WorkspaceFolder.src}/${file.path}.ts`]
        })
      ),
    },
    problems,
  }
}
