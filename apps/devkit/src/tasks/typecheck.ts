import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * tsc, started as the program itself (the `bin` of typescript), or vue-tsc where repo.config.ts says it
 * (`tools.typescript.checker`: it checks the `.vue` files too): typechecks each project of repo.config.ts
 * (`tools.typescript.projects`: here the whole program of the root tsconfig.json), one after the other, and none after
 * one that fails. Every argument it gets is here,
 * but those given after `--` (`toolArgs`), which each project gets.
 */
export const typecheck = defineTask({
  name: 'typecheck',
  alias: 'tc',
  summary: 'Typecheck each project of repo.config.ts with tsc, or vue-tsc.',
  description: 'Runs tsc (or vue-tsc) -p <project> --noEmit: the whole program of the root tsconfig.json.',
  // What tsc takes in for each project of repo.config.ts
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).typescript.files
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).typescript.config
  }),
  isSafeToKill: true,
  timeoutMs: 5 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, toolArgs }) => {
    const { projects, checker = 'tsc' } = repoGlobsOf(root).config.tools.typescript
    for (const project of projects) {
      const args = ['-p', project, '--noEmit', ...toolArgs]
      log.log(`${checker} ${args.join(' ')}`)

      const result = await runNpmBin(checker, args, {
        of: checker === 'tsc' ? 'typescript' : checker,
        cwd: root,
        cancelSignal: stopSignal,
        reject: false,
        onLine: log.line,
      })
      if (result.failed) {
        throw new Error(`${checker} -p ${project} ${describeFailedRun(result)}`)
      }
    }
  },
})
