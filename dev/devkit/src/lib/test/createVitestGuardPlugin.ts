import type { Plugin } from 'vitest/config'
import { checkToolFolders } from '../../repo/files/checkToolFolders'
import { resolveRemovable } from '../../repo/files/resolveRemovable'

/**
 * The plugin of vitest that fails a run before it starts when vitest would write its caches through a link that leads
 * out of the repo, and one with coverage when the folder of the report is a link, or behind one: vitest clears that
 * folder first, and would clear what the link leads to. In the config of vitest it holds however vitest is started.
 */
export function createVitestGuardPlugin(): Plugin {
  return {
    name: 'link-guard',
    configureVitest({ vitest: { config } }) {
      checkToolFolders(config.root)
      if (config.coverage.enabled) {
        resolveRemovable(config.root, config.coverage.reportsDirectory)
      }
    },
  }
}
