import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn knip-check`: unused files, exports and dependencies, and unlisted ones, in the whole repo. */
export const knipCheck = defineTask({
  name: 'knip-check',
  description: 'Find unused files, exports and dependencies with knip (yarn knip-check), in the whole repo.',
  inputFiles: ({ root }) => repoGlobsOf(root).knip.files,
  // Beside its own config, knip reads the configs of the tools it has plugins for
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).knip.config),
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) => runScriptForTask(['knip-check'], context),
})
