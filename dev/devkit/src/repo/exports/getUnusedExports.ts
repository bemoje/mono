import knipConfig from '../../../../../knip.config.ts'
import repo from '../../../../../repo.config.ts'
import type { ExportFile } from './ExportFile'
import type { UnusedExports } from './UnusedExports'
import type { Workspace } from '../workspaces/Workspace'
import { createLibIndexFiles } from './createLibIndexFiles'
import { findUnusedExports } from './findUnusedExports'
import { findWorkspaceContaining } from '../workspaces/findWorkspaceContaining'
import { getDependencyGraphFull } from '../graph/getDependencyGraphFull'
import { getFileImports } from '../graph/getFileImports'
import { getLibSideEffectEntries } from './getLibSideEffectEntries'
import { getRepoTags } from '../config/getRepoTags'
import { getUnusedExportsWorkspaces } from './getUnusedExportsWorkspaces'
import fs from 'fs-extra'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { withUrlLoads } from '../graph/withUrlLoads'
import { globSync } from 'glob'
import { indexTags } from '@bemoje/tags/indexTags'
import path from 'node:path'
import { listRepoFiles } from '../files/listRepoFiles'
import upath from 'upath'

/**
 * The exports of libs, and the files of libs, apps and dev workspaces, that nothing uses (`findUnusedExports`), read from the repo: the
 * import graph with tests, examples and config files (and the folders of the entries that knip.config.ts declares) and
 * an edge to each file that a file loads by `new URL('<path>', import.meta.url)` (a worker), and
 * the files of each lib as `createLibIndexFiles` knows them. Used without being imported: the entry of an app or a dev
 * workspace, a side-effect entry of a lib (`getLibSideEffectEntries`, no export), the entries that knip.config.ts declares for the
 * workspace, and a file that a package.json or a script names by its path. Every workspace gives an entry, also one with
 * nothing to show.
 *
 * @param workspaces - The workspaces to report on. Default: every lib, app and dev workspace but the playground. What the
 * others import still counts.
 */
export async function getUnusedExports(
  workspaces: readonly Workspace[] = getUnusedExportsWorkspaces()
): Promise<UnusedExports[]> {
  const entriesOf = new Map(
    workspaces.map((workspace) => {
      return [workspace, getEntries(workspace)]
    })
  )
  const graph = withUrlLoads(
    await getDependencyGraphFull({
      includeExamples: true,
      entries: [...entriesOf].flatMap(([workspace, entries]) => {
        return entries
          .map((file) => {
            return upath.dirname(file)
          })
          .filter((dir) => {
            return !dir.startsWith(`${workspace.srcDir}`)
          })
      }),
    })
  )
  const index = indexTags(getRepoTags(repo).tags, graph.modules.keys())
  const importsOf = new Map<string, ReturnType<typeof getFileImports>>()
  return findUnusedExports({
    graph,
    workspaces: workspaces.map((workspace) => {
      return {
        workspace,
        exports: workspace.kind === 'lib' ? getExportFiles(workspace) : [],
        entries: entriesOf.get(workspace)!,
      }
    }),
    importedNames: (file, specifier) => {
      if (!importsOf.has(file)) {
        importsOf.set(file, getFileImports(upath.join(graph.root, file)))
      }
      const found = importsOf.get(file)!.filter((one) => {
        return one.specifier === specifier
      })
      const takesAll =
        !found.length ||
        found.some(({ named, namespaceName, defaultName }) => {
          return namespaceName || defaultName || !named.length
        })
      return takesAll
        ? undefined
        : found.flatMap(({ named }) => {
            return named.map((one) => {
              return one.propertyName ?? one.name
            })
          })
    },
    isTagged: (file, tag) => {
      return !!index.byTag.get(tag)?.has(file)
    },
    isNamedByPath: namedBy(readNamingFiles(graph.root)),
  })
}

/** The files of a lib that are its exports, by the `exports` of its package.json that `createLibIndexFiles` makes. */
function getExportFiles(lib: Workspace): ExportFile[] {
  const sideEffects = new Set(
    getLibSideEffectEntries(lib.packageJson).map(({ name }) => {
      return `./${name}`
    })
  )
  return Object.entries(createLibIndexFiles(lib).exports)
    .filter(([subpath]) => {
      return subpath !== '.' && !sideEffects.has(subpath)
    })
    .map(([subpath, source]) => {
      const file = upath.join(lib.path, source)
      return {
        name: subpath.slice('./'.length),
        file,
        kind: upath.basename(upath.dirname(file)) === repo.workspace.types ? 'type' : 'value',
      }
    })
}

/** The text of the files that name other files by path: the package.json of the repo and of each workspace, and the scripts. */
function readNamingFiles(root: string): string {
  const files = [
    repo.paths.packageJson,
    ...getWorkspaces().map((ws) => {
      return upath.join(ws.path, repo.workspace.packageJson)
    }),
    ...listRepoFiles().filter((file) => {
      return file.startsWith(`${repo.paths.scripts}/`)
    }),
  ]
  return files
    .map((file) => {
      return fs.readFileSync(upath.join(root, file), 'utf8')
    })
    .join('\n')
}

/** Whether the text names the file: by its path from the repo root, or from its workspace (`./src/internal/x.ts`). */
function namedBy(text: string): (file: string) => boolean {
  return (file) => {
    const workspace = findWorkspaceContaining(file)
    return text.includes(file) || (!!workspace && text.includes(`./${upath.relative(workspace.path, file)}`))
  }
}

/**
 * What is used without an import of it: the entry of an app or a dev workspace, a side-effect entry of a lib, and the
 * entries that knip.config.ts declares for the workspace (those of the key of its path, else of the key whose pattern
 * matches it), as paths from the repo root.
 */
function getEntries(workspace: Workspace): string[] {
  const configs = knipConfig.workspaces as Record<string, { entry?: string[] }>
  const key =
    workspace.path in configs
      ? workspace.path
      : Object.keys(configs).find((pattern) => {
          return pattern !== '.' && path.posix.matchesGlob(workspace.path, pattern)
        })
  const declared = (key ? (configs[key].entry ?? []) : []).flatMap((glob) => {
    return globSync(glob, { cwd: workspace.absolute(workspace.path) })
  })
  const own =
    workspace.kind === 'lib'
      ? getLibSideEffectEntries(workspace.packageJson).map(({ source }) => {
          return source
        })
      : [upath.relative(workspace.path, workspace.entryPoint)]
  return [
    ...new Set(
      [...declared, ...own].map((file) => {
        return upath.joinSafe(workspace.path, file)
      })
    ),
  ]
}
