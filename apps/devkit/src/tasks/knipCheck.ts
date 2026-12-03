import { REPO_GLOBS } from '../lib/repoGlobs'
import { defineTask } from '@bemoje/tasks/defineTask'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn knip-check`: unused files, exports and dependencies, and unlisted ones, in the whole repo. */
export const knipCheck = defineTask({
  name: 'knip-check',
  description: 'Find unused files, exports and dependencies with knip (yarn knip-check), in the whole repo.',
  inputFiles: [
    '**/*.{ts,tsx,mts,cts,js,cjs,mjs}',
    '**/package.json',
    ...REPO_GLOBS.gitIgnored,
    '!apps/playground/**',
  ],
  // Beside its own config, knip reads the configs of the tools it has plugins for; those are among the input files
  configFiles: withTaskCode(import.meta.url, [
    'knip.config.ts',
    'tsconfig.json',
    'tsconfig.paths.json',
    'vitest.config.ts',
    '.gitignore',
    'yarn.lock',
  ]),
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['knip-check'], context),
})
