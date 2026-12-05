import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import type { WorkspaceSelfImport } from '@bemoje/monorepo/WorkspaceSelfImport'
import colors from 'ansi-colors'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from '@bemoje/monorepo/getWorkspaceSelfImports'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import upath from 'upath'

export interface FixWorkspaceImportsOptions {
  yes?: boolean
  dryRun?: boolean
  quiet?: boolean
  silent?: boolean
  debug?: boolean
  workspaces?: string | string[]
  fixes?: string[]
  /** Default false: it writes and asks nothing. The command passes true. */
  isFix?: boolean
}

/**
 * The command `fix-workspace-imports`.
 *
 * @throws {Error} When an import could not be fixed.
 * @throws {CheckFailedError} When `isFix` is false, naming every import to fix.
 */
export async function fixWorkspaceImportsAction(
  options: FixWorkspaceImportsOptions,
  { logger: log }: { logger: Logger }
) {
  if (options.debug) {
    log.debug({ options })
  }

  const { isFix = false } = options
  const found: string[] = []
  const fixed = { count: 0 }
  const failed = { count: 0, files: [] as string[] }

  const workspaces = options.workspaces
    ? Array.isArray(options.workspaces)
      ? options.workspaces
      : [options.workspaces]
    : undefined

  for (const ws of getWorkspaces()) {
    if (workspaces && !workspaces.includes(upath.basename(ws.path))) {
      continue
    }
    if (options.fixes && !options.fixes.includes('imports')) {
      continue
    }
    const byFile = Map.groupBy(getWorkspaceSelfImports(ws), (imp) => imp.filepath)
    for (const [filepath, imports] of byFile) {
      if (!isFix) {
        const file = upath.relative(ws.root, filepath)
        found.push(...imports.map((imp) => `${file}: replace '${imp.specifier}' with '${imp.withValue}'`))
        continue
      }
      const accepted = await acceptedOf(imports, options, log)
      if (!accepted.length) {
        continue
      }

      try {
        await fs.writeFile(filepath, replaceSpecifiers(await fs.readFile(filepath, 'utf8'), accepted))
        fixed.count += accepted.length
      } catch (error) {
        log.error(error)
        log.error(`Failed to fix import in ${filepath}`)
        failed.count += accepted.length
        failed.files.push(filepath)
      }
    }
  }

  if (!isFix) {
    if (found.length) {
      found.forEach((line) => log.error(line))
      throw new CheckFailedError(`Incorrect imports:\n${found.join('\n')}`)
    }
    return
  }
  if (!options.silent) {
    log.info(`${fixed.count} import${fixed.count === 1 ? '' : 's'} fixed.`)
  }
  if (failed.count) {
    throw new Error(
      `Could not fix ${failed.count} import${failed.count === 1 ? '' : 's'}: ${failed.files.join(', ')}`
    )
  }
}

/** The imports of a file to fix: each is reported, and asked for unless `yes`. None on a dry run. */
async function acceptedOf(
  imports: WorkspaceSelfImport[],
  options: FixWorkspaceImportsOptions,
  log: Logger
): Promise<WorkspaceSelfImport[]> {
  const accepted: WorkspaceSelfImport[] = []
  for (const imp of imports) {
    if (!options.silent) {
      log.info(
        `\nIncorrect import in ${colors.magenta(imp.filepath)}. Replace '${colors.red(imp.specifier)}' with '${colors.green(imp.withValue)}'`
      )
    }
    if (!options.yes && !(await confirmPrompt('Proceed?'))) {
      continue
    }
    if (options.dryRun) {
      log.info(`dryRun. Action skipped: Fix import in: ${imp.filepath}`)
      continue
    }
    accepted.push(imp)
  }
  return accepted
}

/**
 * Puts the new specifier of each import where the parser found the old one, and nothing else, so the layout, the
 * comments and the attributes of the statement stay as they are written. From the end of the file to the start, so
 * that a replacement does not move the place of the ones still to come. A file that has changed since it was read is
 * not written at all.
 */
function replaceSpecifiers(code: string, imports: WorkspaceSelfImport[]): string {
  for (const imp of imports.toSorted((a, b) => b.specifierStart - a.specifierStart)) {
    if (code.slice(imp.specifierStart, imp.specifierEnd) !== imp.specifier) {
      throw new Error(`The import is no longer where it was in the file: ${imp.code}`)
    }
    code = code.slice(0, imp.specifierStart) + imp.withValue + code.slice(imp.specifierEnd)
  }
  return code
}
