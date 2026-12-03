import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn typecheck`: tsc on the whole program of the root tsconfig.json, and on the JavaScript configs that
 * tsconfig.configs.json takes in.
 */
export const typecheck = defineTask({
  name: 'typecheck',
  description:
    'Typecheck the repo (yarn typecheck), the whole program of the root tsconfig.json and the JavaScript configs.',
  // What tsc takes in for each project of repo.config.ts
  inputFiles: ({ root }) => repoGlobsOf(root).typescript.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).typescript.config),
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['typecheck'], context),
})
