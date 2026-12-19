import repo from '../../../repo.config.ts'
import type { ConfigProblem } from './types/ConfigProblem'
import type { LibIndexFiles } from './types/LibIndexFiles'
import type { LibSideEffectEntry } from './types/LibSideEffectEntry'
import { NOT_PUBLISHED_PREFIXES } from './internal/NOT_PUBLISHED_PREFIXES'
import type { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getLibSideEffectEntries } from './getLibSideEffectEntries'
import { hasExtnamePrefix } from './hasExtnamePrefix'
import { readTopLevelExports } from './internal/readTopLevelExports'
import upath from 'upath'

// The two folders of a lib whose files are its exports, from its src folder, each with what its files export
const FOLDERS = [
  { folder: '', kind: 'value' },
  { folder: `${repo.workspace.types}/`, kind: 'type' },
] as const

// What to do with an export beside the name of the file, for a problem to say
const ONE_NAME_FIX =
  'A thing that only this file uses stays in it, without export; one that another file uses has a file of its own, named after it.'

// Where each kind of export goes, for a problem to say
const FOLDER_OF = {
  value: `${repo.workspace.src}/`,
  type: `${repo.workspace.src}/${repo.workspace.types}/`,
} as const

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
 * (function, class, const, enum) in src/, a type (interface, type alias) in src/types/. A default export is a problem.
 * Left out are index.ts itself, and the files that no build publishes, with a semantic extname prefix (`.test.`,
 * `.example.`, `.temp.` etc.).
 *
 * A file in any other folder of src/ is internal, and follows the rule of one name too: it exports its own name and
 * nothing else (a type or a function, and no default export), or nothing at all, as a file that is only run does. A
 * name beside its own is a problem.
 *
 * The index re-exports each file by its own name, and nothing else of it, so that no other name of a file can get out
 * of the lib: `export { foo } from './foo'`, or `export type { Foo } from './types/Foo'` for a name the file exports
 * as a type only. That kind is what the file exports, and not its folder, so that the index of a lib with a misplaced
 * file still loads. A file that breaks the rule is a problem; it is still in the index when it exports its own name,
 * and is not when it does not, as there is nothing to name. Every file is in the `exports`.
 *
 * So is each side-effect entry (`getLibSideEffectEntries`), by the name of its file: a file in a folder of src/ other
 * than types/ that exports nothing, as it is loaded for what it does. Anything else is a problem.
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
            return name !== repo.workspace.entry.lib && !hasExtnamePrefix(name, NOT_PUBLISHED_PREFIXES)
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
    const { names, hasDefault, hasExportStar } = exported
    if (names.size !== 1 || !names.has(name) || hasDefault || hasExportStar) {
      const found = listExports(exported)
      problems.push({
        file: fromRoot,
        key: 'export',
        message: `${fromRoot}: a file in ${FOLDER_OF[kind]} is one export of the lib: a ${kind} named as the file (${name}), and nothing else: no default export. It exports: ${found.join(', ') || 'nothing'}. ${ONE_NAME_FIX}`,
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

  problems.push(...findInternalFileProblems(workspace))
  const sideEffectEntries = getLibSideEffectEntries(workspace.packageJson)
  problems.push(...findSideEffectEntryProblems(workspace, sideEffectEntries))

  // An entry of the exports is the name of a file without its folder: a name of two files is one entry
  const packageJson = workspace.packageJsonPath
  const named = [
    ...files,
    ...sideEffectEntries.map(({ name, source }) => {
      return { name, fromRoot: upath.joinSafe(workspace.path, source) }
    }),
  ]
  for (const [name, same] of Map.groupBy(named, (file) => {
    return file.name
  })) {
    if (same.length > 1) {
      const paths = same.map((file) => {
        return file.fromRoot
      })
      problems.push({
        file: packageJson,
        key: `exports["./${name}"]`,
        message: `${packageJson}: exports: "./${name}" is the name of ${paths.join(' and ')}, and stands for the last of them only. Give each file of a lib a name of its own.`,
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
  // `dk cleanup` would delete it
  if (!indexLines.length) {
    indexLines.push('export {}')
  }

  return {
    indexTs: [...indexLines, ''].join('\n'),
    indexTestTs: INDEX_TEST_TS,
    exports: {
      '.': `./${repo.workspace.src}/${repo.workspace.entry.lib}`,
      ...Object.fromEntries(
        files.map((file) => {
          return [`./${file.name}`, `./${repo.workspace.src}/${file.path}.ts`]
        })
      ),
      ...Object.fromEntries(
        sideEffectEntries.map(({ name, source }) => {
          return [`./${name}`, source]
        })
      ),
    },
    problems,
  }
}

/** What a file exports, for a problem to say: each name, a default, an `export *`. */
function listExports({ names, hasDefault, hasExportStar }: ReturnType<typeof readTopLevelExports>): string[] {
  return [
    ...names.keys(),
    ...(hasDefault ? ['a default export'] : []),
    ...(hasExportStar ? ['export * from'] : []),
  ]
}

/**
 * The problems of the files in the folders of src/ other than src/ and src/types/, which are internal to the lib. Each
 * exports its own name and nothing else, or nothing.
 */
function findInternalFileProblems(workspace: Workspace): ConfigProblem[] {
  const srcPath = workspace.absolute(workspace.srcDir)
  if (!fs.existsSync(srcPath)) {
    return []
  }
  return fs
    .readdirSync(srcPath, { recursive: true, withFileTypes: true })
    .filter((entry) => {
      const folder = upath.relative(srcPath, entry.parentPath)
      return (
        entry.isFile() &&
        entry.name.endsWith('.ts') &&
        !['', 'types'].includes(folder) &&
        !hasExtnamePrefix(entry.name, NOT_PUBLISHED_PREFIXES)
      )
    })
    .map((entry) => {
      return upath.join(entry.parentPath, entry.name)
    })
    .sort()
    .flatMap((path) => {
      const file = upath.join(workspace.srcDir, upath.relative(srcPath, path))
      const name = upath.basename(path, '.ts')
      const exported = readTopLevelExports(fs.readFileSync(path, 'utf8'))
      const found = listExports(exported)
      if (!found.length || (found.length === 1 && exported.names.has(name))) {
        return []
      }
      const extra = found.filter((one) => {
        return one !== name
      })
      const message = `${file}: a file of a lib exports one name, the name of the file (${name}), and nothing else. It exports ${extra.join(', ')}${exported.names.has(name) ? ' beside it' : `, and not ${name}`}. ${ONE_NAME_FIX}`
      return [{ file, key: 'export', message }]
    })
}

/**
 * The problems of the side-effect entries of a lib: each is a file in a folder of src/ other than types/, and exports
 * nothing.
 */
function findSideEffectEntryProblems(workspace: Workspace, entries: LibSideEffectEntry[]): ConfigProblem[] {
  const srcPath = workspace.absolute(workspace.srcDir)
  return entries.flatMap(({ name, source }) => {
    const file = upath.joinSafe(workspace.path, source)
    const path = workspace.absolute(file)
    const folder = upath.dirname(upath.relative(srcPath, path))
    const what = `${workspace.packageJsonPath}: sideEffects names ${source}, which is exported as ${workspace.name}/${name} and built by itself, to be loaded for what it does:`
    if (folder === '.' || folder === repo.workspace.types || folder.startsWith('..') || !path.endsWith('.ts')) {
      return [
        {
          file,
          key: 'sideEffects',
          message: `${what} it is a .ts file in a folder of src/ other than types/, such as src/internal/.`,
        },
      ]
    }
    if (!fs.existsSync(path)) {
      return [{ file, key: 'sideEffects', message: `${what} there is no such file.` }]
    }
    const found = listExports(readTopLevelExports(fs.readFileSync(path, 'utf8')))
    return found.length
      ? [{ file, key: 'export', message: `${what} it exports nothing, but exports ${found.join(', ')}.` }]
      : []
  })
}
