import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { readmeTemplateFilepath } from '../core/constants/paths'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * The READMEs as devkit writes them (`buildReadme`): the root README.md from its template (`readmeTemplateFilepath`),
 * with the exports of the libs, and the list of its exports in the README of each lib, as Prettier formats them. Fails
 * naming each README that is not so; with fix, writes them.
 */
export const readme = defineTask({
  name: 'readme',
  alias: 'r',
  summary: 'Fail on a README that is out of date.',
  description: ['Each is written from its template and the exports of the libs.', 'With --fix, write it.'],
  inputFiles: ({ root }) => {
    const { libPackageJsons, readmes, libSourceFiles, gitIgnored } = repoGlobsOf(root)
    return [readmeTemplateFilepath, ...readmes, ...libPackageJsons, ...libSourceFiles, ...gitIgnored]
  },
  // Prettier formats the READMEs
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).prettier.config
  }),
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).readmes
    },
    after: [emptyFiles, dashChars],
  },
  isSafeToKill: true,
  run: async ({ log, isFix }) => {
    const { buildReadme } = await import('../commands/build_readme')
    await buildReadme(taskLogger(log), { isFix })
  },
})
