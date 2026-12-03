import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { LibPlatform } from '@bemoje/monorepo/LibPlatform'
import type { Logger } from '@bemoje/node/createLogger'
import type { NodeTie } from '@bemoje/monorepo/NodeTie'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { checkFailureToExitCode } from '../lib/checkFailureToExitCode'
import { getAppBuildOptions } from '@bemoje/monorepo/getAppBuildOptions'
import { getAppBundleExternals } from '@bemoje/monorepo/getAppBundleExternals'
import { getDevkitSettings } from '@bemoje/monorepo/getDevkitSettings'
import { getLibNodeTies } from '@bemoje/monorepo/getLibNodeTies'
import { getLibPlatform } from '@bemoje/monorepo/getLibPlatform'
import { getRepoFileProblems } from '@bemoje/monorepo/getRepoFileProblems'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaceKind } from '@bemoje/monorepo/getWorkspaceKind'
import { getWorkspaceProblems } from '@bemoje/monorepo/getWorkspaceProblems'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoGlobs } from '../lib/repoGlobs'

/**
 * The command `platform-check`: `checkPlatforms`, and exit code 1 when it fails. Nothing more is printed for a failure
 * than `checkPlatforms` has printed.
 */
export async function platformCheckAction(_opts: unknown, { logger }: { logger: Logger }) {
  await checkFailureToExitCode(() => checkPlatforms(logger))
}

/**
 * Checks the platform each lib declares in its package.json (`"devkit": { "platform": "node" | "neutral" }`) against
 * what ties it to node (`getLibNodeTies`). It prints the libs declared node and the libs declared neutral (each with
 * its reasons when it is tied to node). For each lib that declares nothing it warns: that it can be declared neutral
 * today, or what ties it to node. It sets no exit code.
 *
 * It is also where the config that devkit reads is checked strictly (`getConfigProblems`), repo.config.ts too: the commands that read it
 * leave out what they cannot take, with a warning, and go on, so that a devkit older than the repo still works (the
 * backup, `yarn DK`). Here every such problem in the repo is printed, and fails the check. So do the files of the repo
 * by their tags (`getRepoFileProblems`): a file git holds that is tagged `temp` or that no tag takes, and a file a tag
 * names that is not there.
 *
 * @param log - Where it prints: its `log`, `warn` and `error`.
 * @throws {CheckFailedError} When a lib declared neutral is tied to node, the config has a problem, or a file of the
 * repo has one by its tags, after it has printed each of them. A lib that declares nothing is not there yet, and never fails the check.
 */
export async function checkPlatforms(log: Logger): Promise<void> {
  const root = getRepoRootDirpath()
  const workspaces = getWorkspaces(root)
  const tiesOf = await getLibNodeTies({ root, workspaces })

  const invalid = (await getConfigProblems(root, workspaces)).map((problem) => problem.message)
  const ofFiles = (await getFileProblems(root)).map((problem) => problem.message)
  // A lib whose declaration is not valid is in none of the lists: its problem says what is wrong
  const declared = new Map<string, LibPlatform | undefined>()
  for (const ws of workspaces.filter((ws) => tiesOf.has(ws.name))) {
    const { platform, problems } = getLibPlatform(ws)
    if (!problems.length) {
      declared.set(ws.name, platform)
    }
  }
  const libsWhere = (platform: LibPlatform | undefined, tied?: boolean) =>
    [...declared]
      .filter(([, declaredPlatform]) => declaredPlatform === platform)
      .map(([lib]) => lib)
      .filter((lib) => tied === undefined || tied === tiesOf.get(lib)!.length > 0)

  const section = (heading: string, lines: string[]) => [
    heading,
    ...(lines.length ? lines : ['none']).map((line) => `  ${line}`),
  ]
  const withReasons = (lib: string, label = lib) => [
    label,
    ...reasonsOf(tiesOf.get(lib)!).map((line) => `  ${line}`),
  ]

  const node = libsWhere('node')
  const neutral = libsWhere('neutral')
  log.log(
    [
      ...section(`Declared node (${node.length}):`, node),
      '',
      ...section(
        `Declared neutral (${neutral.length}):`,
        neutral.flatMap((lib) => (tiesOf.get(lib)!.length ? withReasons(lib, `✗ ${lib}`) : [`✓ ${lib}`]))
      ),
    ].join('\n')
  )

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

  // TODO: every lib is to declare its platform, and the undeclared ones are to be cleaned up or declared. Until then a
  // lib that declares nothing counts as node.
  const platformOf = (lib: string): LibPlatform => declared.get(lib) ?? 'node'
  const failing = [...declared.keys()].filter((lib) => platformOf(lib) === 'neutral' && tiesOf.get(lib)!.length)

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
 * Every problem in the config that devkit reads, which its commands leave out with a warning: what the tasks read when
 * a run starts (`loadRepoGlobs`: repo.config.ts, the ignore files, the `@reads` lines of the tests), and a repo without
 * a repo.config.ts, where no run can start; the workspaces as the root package.json lists them
 * (`getWorkspaceProblems`), the `devkit` field of every workspace (`getDevkitSettings`), and the externals of every
 * app (`getAppBundleExternals`).
 */
export async function getConfigProblems(root: string, workspaces: Workspace[]): Promise<ConfigProblem[]> {
  let ofRun: ConfigProblem[]
  try {
    ofRun = (await loadRepoGlobs(root)).problems
  } catch (error) {
    ofRun = [{ file: RepoRootFile.repoConfig, key: 'default', message: (error as Error).message }]
  }
  return [
    ...ofRun,
    ...getWorkspaceProblems(root),
    ...workspaces.flatMap((ws) => getDevkitSettings(ws).problems),
    ...workspaces
      .filter((ws) => getWorkspaceKind(ws) === 'app')
      .flatMap((ws) => {
        const { bundleDependencies, external } = getAppBuildOptions(ws).options
        return getAppBundleExternals({ workspace: ws, workspaces, bundleDependencies, external }).problems
      }),
  ]
}

/**
 * What is wrong with the files of the repo by its tags (`getRepoFileProblems`). None for a repo without a
 * repo.config.ts, which is a problem of its config already.
 */
async function getFileProblems(root: string) {
  try {
    const { config, tags } = await loadRepoGlobs(root)
    return getRepoFileProblems(root, config, tags.tags)
  } catch {
    return []
  }
}

/** The ties of a lib as lines to read: grouped by built-in, package and lib, one example chain for each package. */
function reasonsOf(ties: NodeTie[]): string[] {
  const groupBy = <T extends NodeTie, K>(kind: T['kind'], keyOf: (tie: T) => K) => {
    const groups = new Map<K, T[]>()
    for (const tie of ties.filter((tie): tie is T => tie.kind === kind)) {
      groups.set(keyOf(tie), [...(groups.get(keyOf(tie)) ?? []), tie])
    }
    return [...groups]
  }
  const unique = (items: string[]) => [...new Set(items)]

  const builtins = groupBy<Extract<NodeTie, { kind: 'builtin' }>, string>('builtin', (tie) => tie.builtin)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([builtin, group]) => {
      const files = unique(group.map((tie) => tie.file)).map((file) =>
        group.some((tie) => tie.file === file && !tie.typeOnly) ? file : `${file} (type only)`
      )
      return `built-in ${builtin}: ${files.join(', ')}`
    })

  const packages = groupBy<Extract<NodeTie, { kind: 'package' }>, string>('package', (tie) => tie.package).flatMap(
    ([name, group]) => {
      const files = unique(group.map((tie) => tie.file)).length
      const shortest = group.reduce((a, b) => (b.chain.length < a.chain.length ? b : a))
      return [
        `package ${name} reaches ${unique(group.map((tie) => tie.builtin))
          .sort()
          .join(', ')}, imported by ${files} file${files === 1 ? '' : 's'}, e.g.:`,
        `  ${shortest.chain.join(' -> ')}`,
      ]
    }
  )

  const diagnostics = ties.flatMap((tie) =>
    tie.kind === 'typecheck' ? [`  ${tie.file}:${tie.line} ${tie.message.replaceAll(/\s*\n\s*/g, ' ')}`] : []
  )
  const typecheck = diagnostics.length ? ["does not typecheck without node's types:", ...diagnostics] : []

  const nodeTypes = ties.flatMap((tie) =>
    tie.kind === 'node-types'
      ? [
          `node's types are loaded when it is typechecked, ${tie.referrers.length ? `referenced by ${tie.referrers.join(', ')}` : 'by a reference that could not be named'}`,
        ]
      : []
  )

  const libs = groupBy<Extract<NodeTie, { kind: 'lib' }>, string>('lib', (tie) => tie.lib).map(
    ([lib, group]) => `imports ${lib}, which is tied to node: ${unique(group.map((tie) => tie.file)).join(', ')}`
  )

  return [...builtins, ...packages, ...typecheck, ...nodeTypes, ...libs]
}
