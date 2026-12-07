import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * tsc, started as the program itself (the `bin` of typescript): typechecks each project of repo.config.ts
 * (`tools.typescript.projects`: the whole program of the root tsconfig.json, and the JavaScript configs that
 * tsconfig.configs.json takes in), one after the other, and none after one that fails. Every argument tsc gets is here,
 * but those given after `--` (`toolArgs`), which each project gets.
 */
export const typecheck = defineTask({
  name: 'typecheck',
  alias: 'tc',
  summary: 'Typecheck each project of repo.config.ts with tsc.',
  description:
    'Runs tsc -p <project> --noEmit: the whole program of the root tsconfig.json and the JavaScript configs.',
  // What tsc takes in for each project of repo.config.ts
  inputFiles: ({ root }) => repoGlobsOf(root).typescript.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).typescript.config),
  isSafeToKill: true,
  timeoutMs: 5 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, toolArgs }) => {
    for (const project of repoGlobsOf(root).config.tools.typescript.projects) {
      const args = ['-p', project, '--noEmit', ...toolArgs]
      log.log(`tsc ${args.join(' ')}`)

      const result = await runNpmBin('tsc', args, {
        of: 'typescript',
        cwd: root,
        cancelSignal: stopSignal,
        reject: false,
        onLine: log.line,
      })
      if (result.failed) {
        throw new Error(`tsc -p ${project} ${describeFailedRun(result)}`)
      }
    }
  },
})
