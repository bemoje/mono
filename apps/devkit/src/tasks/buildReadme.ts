import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { testCoverage } from './testCoverage'
import { withTaskCode } from '../lib/withTaskCode'

/** The READMEs it writes: the root one from its template, the exports into each lib's, and prettier on all. */
const READMES = ['README.md', 'libs/*/README.md', 'apps/*/README.md']

/**
 * `buildReadme`: writes the root README.md from docs/readmeTemplate.md, with the coverage of the last coverage run and
 * the exports of the libs, writes the list of its exports into the README of each lib, and formats the READMEs. After
 * the coverage run, whose summary it shows.
 */
export const buildReadme = defineTask({
  name: 'build-readme',
  description:
    'Write README.md from its template and the exports into the README of each lib (devkit build-readme).',
  dependsOn: [testCoverage],
  inputFiles: ({ root }) => [
    'docs/readmeTemplate.md',
    'package.json',
    ...repoGlobsOf(root).libPackageJsons,
    'libs/*/README.md',
    'apps/*/README.md',
    'libs/*/src/**/*.{ts,tsx,mts,cts}',
    ...repoGlobsOf(root).gitIgnored,
  ],
  // The coverage summary, which git ignores, so not among the input files (it is a 'whole' task: the same); the
  // config of vitest says where the summary is; Prettier formats the READMEs; yarn.lock gives the packages whose
  // descriptions it shows
  configFiles: withTaskCode(import.meta.url, (root) => {
    const { coverageSummary, prettier, tests } = repoGlobsOf(root)
    return [coverageSummary, ...prettier.config, ...tests.config]
  }),
  outputFiles: READMES,
  run: async ({ log }) => {
    const { buildReadme: build } = await import('../commands/build_readme')
    await build(taskLogger(log))
  },
})
