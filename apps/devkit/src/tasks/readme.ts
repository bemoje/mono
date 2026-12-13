import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { prettier } from './prettier'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * The READMEs as devkit writes them (`buildReadme`): each generated part of the root README.md, between its tags, and
 * the list of the exports in the README of each lib, as Prettier formats them. Fails naming each README that is not so;
 * with fix, writes them. The root README.md is read and written, so a hand edit of it runs the task again, and the
 * task, after it wrote it, finds it as it is.
 */
export const readme = defineTask({
  name: 'readme',
  alias: 'r',
  summary: 'Fail on a README that is out of date.',
  description: [
    'Each part of a README between its generated tags is written from the repo.',
    'With --fix, write them.',
  ],
  inputFiles: ({ root }) => {
    const { libPackageJsons, readmes, libSourceFiles, gitIgnored } = repoGlobsOf(root)
    return [...readmes, ...libPackageJsons, ...libSourceFiles, ...gitIgnored]
  },
  // Prettier formats the READMEs
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).prettier.config
  }),
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).readmes
    },
    after: [prettier, emptyFiles, dashChars],
  },
  isSafeToKill: true,
  run: async ({ log, isFix }) => {
    const { buildReadme } = await import('../commands/build_readme')
    await buildReadme(taskLogger(log), { isFix })
  },
})
