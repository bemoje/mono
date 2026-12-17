import repo from '../../../../repo.config.ts'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { LibPlatform } from '@bemoje/monorepo/LibPlatform'
import type { NodeTie } from '@bemoje/monorepo/NodeTie'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { getAppBundleExternals } from '@bemoje/monorepo/getAppBundleExternals'
import { getCopiedNameProblems } from '@bemoje/monorepo/getCopiedNameProblems'
import { getLibNodeTies } from '@bemoje/monorepo/getLibNodeTies'
import { getRepoFileProblems } from '@bemoje/monorepo/getRepoFileProblems'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaceProblems } from '@bemoje/monorepo/getWorkspaceProblems'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { tagProblems } from '@bemoje/tags/tagProblems'

/**
 * Checks the platform each lib declares in its package.json (`"devkit": { "platform": "node" | "neutral" }`) against
 * what ties it to node (`getLibNodeTies`): the task `platform-check`. When the check fails it prints the libs declared
 * node and the libs declared neutral (each with its reasons when it is tied to node). For each lib that declares nothing it warns: that
 * it can be declared neutral today, or what ties it to node.
 *
 * It is also where the config that devkit reads is checked strictly (`getConfigProblems`), repo.config.ts too: the commands that read it
 * leave out what they cannot take, with a warning, and go on. Here every such problem in the repo is printed, and fails the check. So do the files of the repo
 * by their tags (`getRepoFileProblems`): a file git holds that is tagged `temp` or that no tag takes, and a file or a
 * place a tag names where nothing is.
 *
 * @param log - Where it prints: its `log`, `warn` and `error`.
 * @throws {CheckFailedError} When a lib declared neutral is tied to node, the config has a problem, or a file of the
 * repo has one by its tags, after it has printed each of them. A lib that declares nothing is not there yet, and never fails the check.
 */
export async function checkPlatforms(log: ConsoleLike): Promise<void> {
  const root = getRepoRootDirpath()
  const workspaces = getWorkspaces(root)
  const tiesOf = await getLibNodeTies({ root, workspaces })

  const invalid = (await getConfigProblems(root, workspaces)).map((problem) => {
    return problem.message
  })
  const ofFiles = (await getFileProblems(root)).map((problem) => {
    return problem.message
  })
  // A lib whose declaration is not valid is in none of the lists: its problem says what is wrong
  const declared = new Map<string, LibPlatform | undefined>()
  for (const ws of workspaces.filter((ws) => {
    return tiesOf.has(ws.name)
  })) {
    const { platform, problems } = ws.platform
    if (!problems.length) {
      declared.set(ws.name, platform)
    }
  }
  const libsWhere = (platform: LibPlatform | undefined, tied?: boolean) => {
    return [...declared]
      .filter(([, declaredPlatform]) => {
        return declaredPlatform === platform
      })
      .map(([lib]) => {
        return lib
      })
      .filter((lib) => {
        return tied === undefined || tied === tiesOf.get(lib)!.length > 0
      })
  }

  const section = (heading: string, lines: string[]) => {
    return [
      heading,
      ...(lines.length ? lines : ['none']).map((line) => {
        return `  ${line}`
      }),
    ]
  }
  const withReasons = (lib: string, label = lib) => {
    return [
      label,
      ...reasonsOf(tiesOf.get(lib)!).map((line) => {
        return `  ${line}`
      }),
    ]
  }

  // TODO: every lib is to declare its platform, and the undeclared ones are to be cleaned up or declared. Until then a
  // lib that declares nothing counts as node.
  const platformOf = (lib: string): LibPlatform => {
    return declared.get(lib) ?? 'node'
  }
  const failing = [...declared.keys()].filter((lib) => {
    return platformOf(lib) === 'neutral' && tiesOf.get(lib)!.length
  })

  const node = libsWhere('node')
  const neutral = libsWhere('neutral')
  if (invalid.length || ofFiles.length || failing.length) {
    log.log(
      [
        ...section(`Declared node (${node.length}):`, node),
        '',
        ...section(
          `Declared neutral (${neutral.length}):`,
          neutral.flatMap((lib) => {
            return tiesOf.get(lib)!.length ? withReasons(lib, `✗ ${lib}`) : [`✓ ${lib}`]
          })
        ),
      ].join('\n')
    )
  }

  // A lib that declares nothing is not there yet: a warning, never a failure
  for (const lib of libsWhere(undefined, false)) {
    log.warn(`${lib} declares no platform. It is eligible today and can be declared neutral.`)
  }
  for (const lib of libsWhere(undefined, true)) {
    log.warn(
      withReasons(
        lib,
        `${lib} declares no platform, and is tied to node (TODO: declare it node, or clean it up):`
      ).join('\n')
    )
  }

  for (const message of invalid) {
    log.error(message)
  }
  const failures: string[] = []
  if (invalid.length) {
    failures.push(
      `${invalid.length} problem${invalid.length === 1 ? '' : 's'} in the config that devkit reads: the commands leave ${invalid.length === 1 ? 'it' : 'them'} out, with a warning.`
    )
  }
  for (const message of ofFiles) {
    log.error(message)
  }
  if (ofFiles.length) {
    failures.push(
      `${ofFiles.length} file${ofFiles.length === 1 ? '' : 's'} of the repo that the tags of repo.config.ts do not explain, or that git is not to hold.`
    )
  }
  if (failing.length) {
    const tied = `${failing.length} lib${failing.length === 1 ? '' : 's'} declared neutral ${failing.length === 1 ? 'is' : 'are'} tied to node: ${failing.join(', ')}.`
    log.error(tied)
    failures.push(tied)
  }
  if (failures.length) {
    throw new CheckFailedError(failures.join('\n'))
  }
}

/**
 * Every problem in the config that devkit reads, which its commands leave out with a warning: what the commands read when
 * a run starts (`loadRepoGlobs`: the ignore files, the `@reads` lines of the tests), what TypeScript cannot check of the
 * tags (`tagProblems`: a cycle, a tag that says nothing), a name of repo.config.ts that a file which cannot import it
 * writes otherwise (`getCopiedNameProblems`), the workspaces as the root package.json lists them
 * (`getWorkspaceProblems`), the `devkit` field of every workspace (`Workspace.devkitSettings`), and the externals of
 * every app (`getAppBundleExternals`).
 */
async function getConfigProblems(root: string, workspaces: Workspace[]): Promise<ConfigProblem[]> {
  const { problems, tags } = await loadRepoGlobs(root)
  return [
    ...problems,
    ...tagProblems(tags.tags).map(({ tag, message }) => {
      return {
        file: repo.paths.repoConfig,
        key: `tags.${tag}`,
        message: `${repo.paths.repoConfig}: tags.${tag}: ${message}`,
      }
    }),
    ...getCopiedNameProblems(root, tags.tags),
    ...getWorkspaceProblems(root),
    ...workspaces.flatMap((ws) => {
      return ws.devkitSettings.problems
    }),
    ...workspaces
      .filter((ws) => {
        return ws.kind === 'app'
      })
      .flatMap((ws) => {
        const { bundleDependencies, external } = ws.buildOptions.options
        return getAppBundleExternals({ workspace: ws, workspaces, bundleDependencies, external }).problems
      }),
  ]
}

/** What is wrong with the files of the repo by its tags (`getRepoFileProblems`). */
async function getFileProblems(root: string) {
  return getRepoFileProblems(root, repo, (await loadRepoGlobs(root)).tags)
}

/** The ties of a lib as lines to read: grouped by built-in, package and lib, one example chain for each package. */
function reasonsOf(ties: NodeTie[]): string[] {
  const groupBy = <T extends NodeTie, K>(kind: T['kind'], keyOf: (tie: T) => K) => {
    const groups = new Map<K, T[]>()
    for (const tie of ties.filter((tie): tie is T => {
      return tie.kind === kind
    })) {
      groups.set(keyOf(tie), [...(groups.get(keyOf(tie)) ?? []), tie])
    }
    return [...groups]
  }
  const unique = (items: string[]) => {
    return [...new Set(items)]
  }

  const builtins = groupBy<Extract<NodeTie, { kind: 'builtin' }>, string>('builtin', (tie) => {
    return tie.builtin
  })
    .sort(([a], [b]) => {
      return a < b ? -1 : 1
    })
    .map(([builtin, group]) => {
      const files = unique(
        group.map((tie) => {
          return tie.file
        })
      ).map((file) => {
        return group.some((tie) => {
          return tie.file === file && !tie.typeOnly
        })
          ? file
          : `${file} (type only)`
      })
      return `built-in ${builtin}: ${files.join(', ')}`
    })

  const packages = groupBy<Extract<NodeTie, { kind: 'package' }>, string>('package', (tie) => {
    return tie.package
  }).flatMap(([name, group]) => {
    const files = unique(
      group.map((tie) => {
        return tie.file
      })
    ).length
    const shortest = group.reduce((a, b) => {
      return b.chain.length < a.chain.length ? b : a
    })
    return [
      `package ${name} reaches ${unique(
        group.map((tie) => {
          return tie.builtin
        })
      )
        .sort()
        .join(', ')}, imported by ${files} file${files === 1 ? '' : 's'}, e.g.:`,
      `  ${shortest.chain.join(' -> ')}`,
    ]
  })

  const diagnostics = ties.flatMap((tie) => {
    return tie.kind === 'typecheck'
      ? [`  ${tie.file}:${tie.line} ${tie.message.replaceAll(/\s*\n\s*/g, ' ')}`]
      : []
  })
  const typecheck = diagnostics.length ? ["does not typecheck without node's types:", ...diagnostics] : []

  const nodeTypes = ties.flatMap((tie) => {
    return tie.kind === 'node-types'
      ? [
          `node's types are loaded when it is typechecked, ${tie.referrers.length ? `referenced by ${tie.referrers.join(', ')}` : 'by a reference that could not be named'}`,
        ]
      : []
  })

  const libs = groupBy<Extract<NodeTie, { kind: 'lib' }>, string>('lib', (tie) => {
    return tie.lib
  }).map(([lib, group]) => {
    return `imports ${lib}, which is tied to node: ${unique(
      group.map((tie) => {
        return tie.file
      })
    ).join(', ')}`
  })

  return [...builtins, ...packages, ...typecheck, ...nodeTypes, ...libs]
}
