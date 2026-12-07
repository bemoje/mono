import { defineTask } from '@bemoje/tasks/defineTask'
import { prettier } from './prettier'
import { readmeTemplateFilepath } from '../core/constants/paths'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { testCoverage } from './testCoverage'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * The READMEs as devkit writes them (`buildReadme`): the root README.md from its template (`readmeTemplateFilepath`),
 * with the coverage of the last coverage run and the exports of the libs, and the list of its exports in the README of
 * each lib, as Prettier formats them. Fails naming each README that is not so; with fix, writes them. After the
 * coverage run, whose summary it shows.
 */
export const readme = defineTask({
  name: 'readme',
  alias: 'r',
  summary: 'Fail on a README that is out of date.',
  description: ['Each is written from its template and the exports of the libs.', 'With --fix, write it.'],
  dependsOn: [testCoverage],
  inputFiles: ({ root }) => {
    const { libPackageJsons, readmes, libSourceFiles, gitIgnored } = repoGlobsOf(root)
    return [readmeTemplateFilepath, ...readmes, ...libPackageJsons, ...libSourceFiles, ...gitIgnored]
  },
  // The coverage summary, which git ignores, so not among the input files (it is a 'whole' task: the same); the
  // config of vitest says where the summary is; Prettier formats the READMEs; yarn.lock gives the packages whose
  // descriptions it shows
  configFiles: withTaskCode(import.meta.url, (root) => {
    const { coverageSummary, prettier, tests } = repoGlobsOf(root)
    return [coverageSummary, ...prettier.config, ...tests.config]
  }),
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).readmes,
    // After the last of the fixers: each writes what the other reads
    after: [prettier],
  },
  isSafeToKill: true,
  run: async ({ log, isFix }) => {
    const { buildReadme } = await import('../commands/build_readme')
    await buildReadme(taskLogger(log), { isFix })
  },
})
