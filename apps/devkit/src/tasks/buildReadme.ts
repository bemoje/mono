import { defineTask } from '@bemoje/tasks/defineTask'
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
  inputFiles: [
    'docs/readmeTemplate.md',
    'package.json',
    'libs/*/package.json',
    'libs/*/README.md',
    'apps/*/README.md',
    'libs/*/src/**/*.{ts,tsx,mts,cts}',
    '.dist/coverage/coverage-summary.json',
    '!**/*.temp.*',
    '!**/*.wip.*',
  ],
  // vitest.config.ts says where the summary is; prettier formats the READMEs; yarn.lock gives the packages whose
  // descriptions it shows
  configFiles: withTaskCode(import.meta.url, [
    'vitest.config.ts',
    'prettier.config.ts',
    '.editorconfig',
    'yarn.lock',
  ]),
  outputFiles: READMES,
  run: async ({ log }) => {
    const { buildReadme: build } = await import('../commands/build_readme')
    await build(taskLogger(log))
  },
})
