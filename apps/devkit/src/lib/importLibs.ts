import type { Logger } from '@mono/node'
import fs from 'fs-extra'
import { getTsconfigBasePathsJsonPath } from '../core/constants/paths'
import { toError } from '@mono/node'

/**
 * Imports and caches library modules from the monorepo's built artifacts.
 */
export async function importLibs({ logger }: { logger: Logger }): Promise<Map<string, Record<string, unknown>>> {
  const paths = (await fs.readJson(getTsconfigBasePathsJsonPath())).compilerOptions.paths
  const mod = Object.fromEntries(
    (
      await Promise.all(
        Object.keys(paths)
          .filter((p) => p.startsWith('@mono/') && !p.includes('/scripts'))
          .map(async (ws) => {
            try {
              const imps = await import(ws)
              return [ws.split('/')[1], imps]
            } catch (error) {
              logger.error(`Error importing ${ws}:`, toError(error).message)
              return null
            }
          })
      )
    ).filter((entry) => entry !== null)
  )
  const entries = Object.entries(mod) as [string, Record<string, unknown>][]
  return new Map(entries)
}

/**
 * Gets all possible import statements for library exports.
 */
export async function getLibsImportStatements({ logger }: { logger: Logger }): Promise<string[]> {
  const map = await importLibs({ logger })
  return [...map.entries()].flatMap(([lib, mod]) =>
    Object.keys(mod)
      .filter((name) => name !== 'default')
      .map((name) => `import { ${name} } from '@mono/${lib}'`)
  )
}
