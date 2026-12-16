import type { RepoConfig } from '@bemoje/monorepo/RepoConfig'
import repo from '../../../../repo.config.ts'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { eslint } from './eslint'
import { findBuildInfoFiles } from '../lib/findBuildInfoFiles'
import { missingDependencies } from './missingDependencies'
import { prettier } from './prettier'
import { readme } from './readme'
import { removeToolCache } from '../lib/removeToolCache'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** The package of each checker. */
const PACKAGE_OF: Record<RepoConfig['tools']['typescript']['checker'], string> = {
  'tsc': 'typescript',
  'vue-tsc': 'vue-tsc',
}

/**
 * tsc, started as the program itself (the `bin` of typescript), or vue-tsc where repo.config.ts says it
 * (`tools.typescript.checker`: it checks the `.vue` files too): typechecks each project of repo.config.ts
 * (`tools.typescript.projects`: here the whole program of the root tsconfig.json), one after the other, and none after
 * one that fails, every time. The cache is the build info of the project (`incremental`, `tsBuildInfoFile` of its
 * tsconfig), which decides what there is to check; a forced run deletes the file first. It starts after every fixer
 * that is in the run, so that none writes a file while it reads. Every argument it gets is here, but those given after
 * `--` (`toolArgs`), which each project gets.
 */
export const typecheck = defineTask({
  name: 'typecheck',
  alias: 'tc',
  summary: 'Typecheck each project of repo.config.ts with tsc, or vue-tsc.',
  description: 'Runs tsc (or vue-tsc) -p <project> --noEmit: the whole program of the root tsconfig.json.',
  after: [missingDependencies, readme, eslint, prettier],
  isSafeToKill: true,
  timeoutMs: 5 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isForced, toolArgs }) => {
    const { projects, checker } = repo.tools.typescript
    if (isForced) {
      for (const buildInfoFile of await findBuildInfoFiles(root, projects)) {
        await removeToolCache(root, buildInfoFile, log)
      }
    }
    for (const project of projects) {
      const args = ['-p', project, '--noEmit', ...toolArgs]
      log.log(`${checker} ${args.join(' ')}`)

      const result = await runNpmBin(checker, args, {
        of: PACKAGE_OF[checker],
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
