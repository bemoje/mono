import repo from '../../../../../repo.config.ts'
import type { FindUnusedExportsInput } from './FindUnusedExportsInput'
import type { UnusedExports } from './UnusedExports'
import type { Workspace } from '../workspaces/Workspace'
import upath from 'upath'
import { getOrCreate } from '@bemoje/object/getOrCreate'

// What is not a use of a file of a lib, by tag: the owner's reading of "real use"
const NOT_USE_BY_OWN_LIB = ['test', 'example', 'benchmark', 'temp'] as const
const NOT_USE_BY_ANYONE = ['playground'] as const

/**
 * Which exports of the libs nothing uses, by the import graph of the repo. An export is a file of a lib's src/ or
 * src/types/ (one name, the name of the file), so it is used when a file imports that file: by its subpath
 * (`@bemoje/lib/name`), by a relative path, or through the index of the lib (`@bemoje/lib`), where the names taken from
 * the index are the files used (`import *` and `export *` take all). Type-only imports and dynamic imports count.
 *
 * Not a use: the index of the lib (it re-exports all), the test support of the lib (its `src/tests/` folder), a test,
 * example, benchmark or temp file of the lib itself (a test of another workspace is a use), and anything in the
 * playground.
 *
 * Each lib gives its exports that are used by nothing, and its dead files: its internal files (a subfolder of src/
 * other than types/), and for an app or a dev workspace all its files, that nothing uses but what is not a use, or
 * other dead files: found from the files that are used, so a cycle of dead files is found. An entry and a
 * file named by path (`isNamedByPath`) is used.
 */
export function findUnusedExports(input: FindUnusedExportsInput): UnusedExports[] {
  const {
    graph,
    workspaces,
    importedNames,
    isTagged,
    isNamedByPath = () => {
      return false
    },
  } = input
  const libs = workspaces.filter(({ workspace }) => {
    return workspace.kind === 'lib'
  })
  const libOfIndex = new Map(
    libs.map(({ workspace }) => {
      return [upath.join(workspace.srcDir, repo.workspace.entry.lib), workspace]
    })
  )
  const workspaceOf = (file: string) => {
    return graph.modules.get(file)?.workspace
  }
  const candidatesOf = new Map(
    workspaces.map(({ workspace }) => {
      return [workspace, findCandidates(workspace)]
    })
  )
  const exportOfFile = new Map(
    workspaces.flatMap(({ exports }) => {
      return exports.map((exported) => {
        return [exported.file, exported] as const
      })
    })
  )
  const isCandidate = new Set([...candidatesOf.values()].flat())
  const usersOf = new Map<string, Set<string>>()
  const addUser = (file: string, user: string) => {
    if (file !== user) {
      getOrCreate(usersOf, file, () => {
        return new Set()
      }).add(user)
    }
  }

  for (const [user, { dependencies }] of graph.modules) {
    for (const { resolved, specifier } of dependencies) {
      if (exportOfFile.has(resolved) || isCandidate.has(resolved)) {
        addUser(resolved, user)
      }
      const lib = libOfIndex.get(resolved)
      if (lib && user !== resolved) {
        const names = importedNames(user, specifier)
        for (const exported of libs.find((one) => {
          return one.workspace === lib
        })!.exports) {
          if (!names || names.includes(exported.name)) {
            addUser(exported.file, user)
          }
        }
      }
    }
  }

  return workspaces.map(({ workspace: lib, exports, entries }) => {
    const isUse = isUseBy(lib)
    const usersOfFile = (file: string) => {
      return [...(usersOf.get(file) ?? [])].filter(isUse)
    }
    return {
      workspace: lib,
      exportCount: exports.length,
      unused: exports.filter(({ file }) => {
        return !usersOfFile(file).length
      }),
      deadFiles: findDeadFiles(lib, entries, usersOfFile),
    }
  })

  // The files that can be dead: of a lib its internal files, of any other all of them, but a test, an example, a
  // benchmark, a temp or a config file, and the test support
  function findCandidates(workspace: Workspace): string[] {
    const support = `${upath.join(workspace.srcDir, repo.workspace.tests)}/`
    return [...graph.modules.keys()].filter((file) => {
      return (
        workspaceOf(file)?.path === workspace.path &&
        (workspace.kind !== 'lib' || isTagged(file, 'internal')) &&
        !file.startsWith(support) &&
        ![...NOT_USE_BY_OWN_LIB, 'config' as const].some((tag) => {
          return isTagged(file, tag)
        })
      )
    })
  }

  function isUseBy(lib: Workspace) {
    const index = upath.join(lib.srcDir, repo.workspace.entry.lib)
    const support = `${upath.join(lib.srcDir, repo.workspace.tests)}/`
    return (user: string): boolean => {
      const isOwn = workspaceOf(user)?.path === lib.path
      return (
        !(lib.kind === 'lib' && user === index) &&
        !NOT_USE_BY_ANYONE.some((tag) => {
          return isTagged(user, tag)
        }) &&
        !(
          isOwn &&
          (user.startsWith(support) ||
            NOT_USE_BY_OWN_LIB.some((tag) => {
              return isTagged(user, tag)
            }))
        )
      )
    }
  }

  function findDeadFiles(
    lib: Workspace,
    entries: readonly string[],
    usersOfFile: (file: string) => string[]
  ): string[] {
    const isEntry = new Set(entries)
    const candidates = candidatesOf.get(lib)!
    const isOfCandidates = new Set(candidates)
    // Live: named outside the imports, or used by what is not an internal file of the lib, or by a live file
    const live = new Set(
      candidates.filter((file) => {
        return (
          isEntry.has(file) ||
          isNamedByPath(file) ||
          usersOfFile(file).some((user) => {
            return !isOfCandidates.has(user)
          })
        )
      })
    )
    let changed = true
    while (changed) {
      changed = false
      for (const file of candidates) {
        if (
          !live.has(file) &&
          usersOfFile(file).some((user) => {
            return live.has(user)
          })
        ) {
          live.add(file)
          changed = true
        }
      }
    }
    const dead = candidates.filter((file) => {
      return !live.has(file)
    })
    return dead.sort()
  }
}
