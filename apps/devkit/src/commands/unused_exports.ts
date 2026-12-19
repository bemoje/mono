import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ExportFile } from '@bemoje/monorepo/ExportFile'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { UnusedExports } from '@bemoje/monorepo/UnusedExports'
import colors from 'ansi-colors'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { getUnusedExports } from '@bemoje/monorepo/getUnusedExports'
import { getUnusedExportsWorkspaces } from '@bemoje/monorepo/getUnusedExportsWorkspaces'

/**
 * `dk report unused-exports [workspace]`: prints what nothing uses (`getUnusedExports`), per lib and app with something
 * to show: the exports of a lib imported by nothing, those imported only inside the lib, each with its file, and the
 * dead files, which only their own tests use. Whether the workspace is published is said: an export of a published lib
 * may be for users outside the repo, a dead file is dead all the same. The counts last. With `json`, the same as JSON.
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
  const found = (await getUnusedExports(selected)).filter(({ unused, onlyInsideLib, deadFiles }) => {
    return unused.length || onlyInsideLib.length || deadFiles.length
  })
  if (opts.json) {
    logger.log(JSON.stringify(found.map(toJson), null, 2))
    return
  }
  for (const one of found) {
    logger.log(describeWorkspace(one))
  }
  logger.log(describeCounts(found, selected.length))
}

function toJson({ workspace, exportCount, unused, onlyInsideLib, deadFiles }: UnusedExports) {
  return {
    workspace: workspace.name,
    path: workspace.path,
    kind: workspace.kind,
    published: !workspace.isPrivate,
    exportCount,
    imported_by_nothing: unused,
    imported_only_inside_its_lib: onlyInsideLib,
    dead_files: deadFiles,
  }
}

function describeWorkspace({ workspace, exportCount, unused, onlyInsideLib, deadFiles }: UnusedExports): string {
  const isLib = workspace.kind === 'lib'
  const published = workspace.isPrivate ? 'private' : 'published'
  const counted = isLib
    ? `${published}; ${unused.length + onlyInsideLib.length} of ${exportCount} exports`
    : `app, ${published}`
  const group = (title: string, exports: ExportFile[]) => {
    return exports.length
      ? [
          `  ${title}`,
          ...exports.map(({ name, file }) => {
            return `    ${colors.yellow(name)} ${colors.dim(file)}`
          }),
        ]
      : []
  }
  return [
    `${colors.magenta(workspace.name)} ${colors.dim(`(${counted})`)}`,
    ...group('Imported by nothing but its own tests and the index:', unused),
    ...group('Imported only inside its own lib:', onlyInsideLib),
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

function describeCounts(found: UnusedExports[], workspaceCount: number): string {
  const sum = (pick: (one: UnusedExports) => number) => {
    return found.reduce((total, one) => {
      return total + pick(one)
    }, 0)
  }
  const note = found.some(({ workspace, unused, onlyInsideLib }) => {
    return !workspace.isPrivate && unused.length + onlyInsideLib.length
  })
    ? 'A line of an export of a published lib is a question, not a verdict: it may be for users outside this repo.\n'
    : ''
  return `${note}${found.length} of ${workspaceCount} libs and apps have something to show: ${sum((one) => {
    return one.unused.length
  })} exports imported by nothing, ${sum((one) => {
    return one.onlyInsideLib.length
  })} imported only inside their own lib, of ${sum((one) => {
    return one.exportCount
  })} exports; ${sum((one) => {
    return one.deadFiles.length
  })} dead files.`
}
