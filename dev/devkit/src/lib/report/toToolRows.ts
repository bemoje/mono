import type { ReportRow } from './ReportRow'
import type { ReportedTools } from './ReportedTools'

/** The tools as rows: the query of each, the projects typechecked, and what runs the tests besides their imports. */
export function toToolRows({ typescript, ...selections }: ReportedTools): ReportRow[] {
  const { config, testReads } = selections.vitest
  const ofFile = (tool: string, what: string, file: string, takes: string | null = null) => {
    return { tool, what, file, takes, files: null }
  }
  return [
    ...Object.entries(selections).map(([tool, { query, files }]) => {
      return { tool, what: 'query', file: null, takes: query, files }
    }),
    ...typescript.projects.map((project) => {
      return ofFile('typescript', 'project', project)
    }),
    ...config.map((file) => {
      return ofFile('vitest', 'runs every test', file)
    }),
    ...Object.entries(testReads).map(([test, globs]) => {
      return ofFile('vitest', 'test reads', test, globs.join(' '))
    }),
  ]
}
