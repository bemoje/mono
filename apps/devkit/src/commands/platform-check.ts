import repo from '../../../../repo.config.ts'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { LibPlatform } from '@bemoje/monorepo/LibPlatform'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { describeNodeTies } from '@bemoje/monorepo/describeNodeTies'
import { getConfigProblems } from '@bemoje/monorepo/getConfigProblems'
import { getLibNodeTies } from '@bemoje/monorepo/getLibNodeTies'
import { getRepoFileProblems } from '@bemoje/monorepo/getRepoFileProblems'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'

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
 * @throws {CheckFailedError} When a lib declared neutral is tied to node, the config has a problem, or a file of the
 * repo has one by its tags, after it has printed each of them. A lib that declares nothing is not there yet, and never fails the check.
 */
export async function platformCheckAction({
  logger: log,
}: RunContextOf<DevkitCommands['platform-check']>): Promise<void> {
  const workspaces = getWorkspaces()
  const tiesOf = await getLibNodeTies()

  const invalid = (await getConfigProblems()).map((problem) => {
    return problem.message
  })
  const ofFiles = getRepoFileProblems(repo, (await loadRepoGlobs()).tags).map((problem) => {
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
      ...describeNodeTies(tiesOf.get(lib)!).map((line) => {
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
