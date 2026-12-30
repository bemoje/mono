import type { ReportedTools } from './ReportedTools'
import { TEST_CONFIG_PATHS } from '../../repo/config/TEST_CONFIG_PATHS'
import { renderColumns } from './renderColumns'

/** The text of the tools: the number of files of each and the query of them, then what runs the tests. */
export function renderReportedTools({ typescript, ...selections }: ReportedTools): string {
  const { configuredBy, config, testReads } = selections.vitest
  return [
    'Tools: the number of files of each, and their query (`report files <query>` lists them)',
    ...renderColumns(
      [
        ...Object.entries(selections).map(([name, { query, files }]) => {
          return [name, String(files), query]
        }),
        ['typescript', '', `the projects of ${typescript.projects.join(' ')}`],
      ],
      { right: [1] }
    ),
    `A change to one of ${config.length} files runs every test (--json lists them): those of the tags ${configuredBy.join(' ')}, and ${TEST_CONFIG_PATHS.join(', ')}.`,
    'Tests that also run for a change to what they read without importing it:',
    ...Object.keys(testReads).map((test) => {
      return `  ${test}`
    }),
  ].join('\n')
}
