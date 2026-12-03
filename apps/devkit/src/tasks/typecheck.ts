import { defineTask } from '@bemoje/tasks/defineTask'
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
  // What tsc takes in by itself (tsconfig.json has no `include`), without its `exclude`. Its `**` enters no folder
  // and takes no file whose name begins with a dot. Then the `include` of tsconfig.configs.json
  inputFiles: [
    '**/*.{ts,tsx,mts,cts}',
    'tsup.config.base.mjs',
    '{apps,libs}/*/tsup.config.mjs',
    '!**/.*',
    '!**/.*/**',
    '!**/dist/**',
    '!.dist/**',
    '!apps/playground/**',
  ],
  configFiles: withTaskCode(import.meta.url, [
    'tsconfig.json',
    'tsconfig.configs.json',
    'tsconfig.paths.json',
    'package.json',
    'yarn.lock',
  ]),
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['typecheck'], context),
})
