import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { UnusedExports } from '@bemoje/monorepo/UnusedExports'
import colors from 'ansi-colors'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { getUnusedExports } from '@bemoje/monorepo/getUnusedExports'
import { getUnusedExportsWorkspaces } from '@bemoje/monorepo/getUnusedExportsWorkspaces'

/**
 * `dk report unused-exports [workspace]`: prints what nothing uses (`getUnusedExports`), per lib and app with something
 * to show: the exports of a lib imported by nothing, each with its file, and the dead files, which only their own
 * tests use. Whether the workspace is published is said: an export of a published lib
 * may be for users outside the repo, a dead file is dead all the same. Then the workspaces with nothing to show, and
 * the counts, which are of every workspace looked at. With `json`, those with something to show as JSON.
 * A report: it exits with 0 whatever it finds, with 1 for a workspace that is not a lib or an app.
 *
 * @param args.workspace - A lib or app by its directory name, its path or its package name. Default: every lib and app
 * but the playground.
 */
export async function unusedExportsAction({
  args: [name],
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['unused-exports']>): Promise<void> {
  const reported = getUnusedExportsWorkspaces()
  const selected =
    name === undefined
      ? reported
      : reported.filter((workspace) => {
          return workspace === findWorkspace(name)
        })
  if (!selected.length) {
    logger.error(
      `${name} is no lib or app. They are: ${reported
        .map((workspace) => {
          return workspace.name
        })
        .join(', ')}.`
    )
    process.exitCode = 1
    return
  }
  const looked = await getUnusedExports(selected)
  const found = looked.filter(hasSomethingToShow)
  if (opts.json) {
    logger.log(JSON.stringify(found.map(toJson), null, 2))
    return
  }
  for (const one of found) {
    logger.log(describeWorkspace(one))
  }
  const clean = looked.filter((one) => {
    return !hasSomethingToShow(one)
  })
  if (clean.length) {
    logger.log(
      `Nothing to show in: ${clean
        .map(({ workspace }) => {
          return workspace.name
        })
        .join(', ')}`
    )
  }
  logger.log(describeCounts(looked, found))
}

function hasSomethingToShow({ unused, deadFiles }: UnusedExports): boolean {
  return unused.length > 0 || deadFiles.length > 0
}

function toJson({ workspace, exportCount, unused, deadFiles }: UnusedExports) {
  return {
    workspace: workspace.name,
    path: workspace.path,
    kind: workspace.kind,
    published: !workspace.isPrivate,
    exportCount,
    imported_by_nothing: unused,
    dead_files: deadFiles,
  }
}

function describeWorkspace({ workspace, exportCount, unused, deadFiles }: UnusedExports): string {
  const isLib = workspace.kind === 'lib'
  const published = workspace.isPrivate ? 'private' : 'published'
  const counted = isLib ? `${published}; ${unused.length} of ${exportCount} exports` : `app, ${published}`
  return [
    `${colors.magenta(workspace.name)} ${colors.dim(`(${counted})`)}`,
    ...(unused.length
      ? [
          '  Imported by nothing but its own tests and the index:',
          ...unused.map(({ name, file }) => {
            return `    ${colors.yellow(name)} ${colors.dim(file)}`
          }),
        ]
      : []),
    ...(deadFiles.length
      ? [
          isLib
            ? '  Internal files that nothing uses but tests (dead code, for a published lib too):'
            : '  Files that nothing uses but its own tests (dead code):',
          ...deadFiles.map((file) => {
            return `    ${colors.dim(file)}`
          }),
        ]
      : []),
    '',
  ].join('\n')
}

function describeCounts(looked: UnusedExports[], found: UnusedExports[]): string {
  const sum = (pick: (one: UnusedExports) => number) => {
    return looked.reduce((total, one) => {
      return total + pick(one)
    }, 0)
  }
  const note = found.some(({ workspace, unused }) => {
    return !workspace.isPrivate && unused.length
  })
    ? 'A line of an export of a published lib is a question, not a verdict: it may be for users outside this repo.\n'
    : ''
  return `${note}${found.length} of ${looked.length} libs and apps have something to show: ${sum((one) => {
    return one.unused.length
  })} exports imported by nothing, of ${sum((one) => {
    return one.exportCount
  })} exports; ${sum((one) => {
    return one.deadFiles.length
  })} dead files.`
}
