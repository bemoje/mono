import type { Logger } from '@bemoje/node/createLogger'
import colors from 'ansi-colors'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from '@bemoje/monorepo/getWorkspaceSelfImports'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import pathe from 'pathe'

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

  const workspaces = options.workspaces
    ? Array.isArray(options.workspaces)
      ? options.workspaces
      : [options.workspaces]
    : undefined

  for (const ws of getWorkspaces()) {
    if (workspaces && !workspaces.includes(pathe.basename(ws.path))) {
      continue
    }
    if (options.fixes && !options.fixes.includes('imports')) {
      continue
    }
    for (const { filepath, replaceValue, withValue } of getWorkspaceSelfImports(ws)) {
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
        // The name as it is: a dot in it is a dot, not any character
        await fs.writeFile(filepath, code.replaceAll(replaceValue, withValue))
        fixed.count++
      } catch (error) {
        log.error(error)
        log.error(`Failed to fix import in ${filepath}`)
      }
    }
  }

  if (!options.silent) {
    log.info(`${fixed.count} import${fixed.count === 1 ? '' : 's'} fixed.`)
  }
}
