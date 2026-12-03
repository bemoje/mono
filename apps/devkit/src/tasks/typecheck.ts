import { defineTask } from '@bemoje/tasks/defineTask'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn typecheck`: tsc on the whole program of the root tsconfig.json. */
export const typecheck = defineTask({
  name: 'typecheck',
  description: 'Typecheck the repo (yarn typecheck), the whole program of the root tsconfig.json.',
  // What tsc takes in by itself (tsconfig.json has no `include`), without its `exclude`. Its `**` enters no folder
  // and takes no file whose name begins with a dot
  inputFiles: ['**/*.{ts,tsx,mts,cts}', '!**/.*', '!**/.*/**', '!**/dist/**', '!.dist/**', '!apps/playground/**'],
  configFiles: withTaskCode(import.meta.url, [
    'tsconfig.json',
    'tsconfig.paths.json',
    'package.json',
    'yarn.lock',
  ]),
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['typecheck'], context),
})
