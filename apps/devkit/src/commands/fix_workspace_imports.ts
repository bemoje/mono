import type { Logger } from '@bemoje/node/createLogger'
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
}

export async function fixWorkspaceImportsAction(
  options: FixWorkspaceImportsOptions,
  { logger: log }: { logger: Logger }
) {
  if (options.debug) {
    log.debug({ options })
  }

  const fixed = { count: 0 }
  const failed: string[] = []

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
    for (const { filepath, statement, fixedStatement, replaceValue, withValue } of getWorkspaceSelfImports(ws)) {
      if (!options.silent) {
        log.info(
          `\nIncorrect import in ${colors.magenta(filepath)}. Replace '${colors.red(replaceValue)}' with '${colors.green(withValue)}'`
        )
      }

      if (!options.yes && !(await confirmPrompt('Proceed?'))) {
        continue
      }

      if (options.dryRun) {
        log.info(`dryRun. Action skipped: Fix import in: ${filepath}`)
        continue
      }

      try {
        const code = await fs.readFile(filepath, 'utf8')
        // Only this import statement, the first one in the file that is not fixed yet: the name elsewhere in the file
        // stays, and another import of the workspace gets a target of its own. The text as it is, not a pattern.
        const index = code.indexOf(statement)
        if (index === -1) {
          throw new Error(`The import is no longer in the file: ${statement}`)
        }
        await fs.writeFile(filepath, code.slice(0, index) + fixedStatement + code.slice(index + statement.length))
        fixed.count++
      } catch (error) {
        log.error(error)
        log.error(`Failed to fix import in ${filepath}`)
        failed.push(filepath)
      }
    }
  }

  if (!options.silent) {
    log.info(`${fixed.count} import${fixed.count === 1 ? '' : 's'} fixed.`)
  }
  if (failed.length) {
    throw new Error(`Could not fix ${failed.length} import${failed.length === 1 ? '' : 's'}: ${failed.join(', ')}`)
  }
}
