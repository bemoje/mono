import type { Plugin } from 'vitest/config'
import { resolveRemovable } from '../../repo/files/resolveRemovable'

/**
 * The plugin of vitest that fails a run with coverage before it starts when the folder of the report is a link, or
 * behind one: vitest clears that folder first, and would clear what the link leads to. In the config of vitest it holds
 * however vitest is started.
 */
export function createCoverageGuardPlugin(): Plugin {
  return {
    name: 'coverage-guard',
    configureVitest({ vitest: { config } }) {
      if (config.coverage.enabled) {
        resolveRemovable(config.root, config.coverage.reportsDirectory)
      }
    },
  }
}
