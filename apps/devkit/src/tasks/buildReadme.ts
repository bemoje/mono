import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { prettierFix } from './prettierFix'
import { readmeTemplateFilepath } from '../core/constants/paths'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { testCoverage } from './testCoverage'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `buildReadme`: writes the root README.md from its template (`readmeTemplateFilepath`), with the coverage of the last coverage run and
 * the exports of the libs, writes the list of its exports into the README of each lib, and formats the READMEs. After
 * the coverage run, whose summary it shows.
 */
export const buildReadme = defineTask({
  name: 'build-readme',
  description:
    'Write README.md from its template and the exports into the README of each lib (devkit build-readme).',
  dependsOn: [testCoverage],
  // In a gate with the fixers, after them: each writes what the other reads. The last of them reaches the others
  after: [prettierFix],
  inputFiles: ({ root }) => {
    const { libPackageJsons, readmes, libSourceFiles, gitIgnored } = repoGlobsOf(root)
    return [
      readmeTemplateFilepath,
      RepoRootFile.packageJson,
      ...libPackageJsons,
      ...readmes.filter((file) => file !== RepoRootFile.readme),
      ...libSourceFiles,
      ...gitIgnored,
    ]
  },
  // The coverage summary, which git ignores, so not among the input files (it is a 'whole' task: the same); the
  // config of vitest says where the summary is; Prettier formats the READMEs; yarn.lock gives the packages whose
  // descriptions it shows
  configFiles: withTaskCode(import.meta.url, (root) => {
    const { coverageSummary, prettier, tests } = repoGlobsOf(root)
    return [coverageSummary, ...prettier.config, ...tests.config]
  }),
  // The READMEs it writes: the root one from its template, the exports into each lib's, and prettier on all
  outputFiles: ({ root }) => repoGlobsOf(root).readmes,
  run: async ({ log }) => {
    const { buildReadme: build } = await import('../commands/build_readme')
    await build(taskLogger(log))
  },
})
