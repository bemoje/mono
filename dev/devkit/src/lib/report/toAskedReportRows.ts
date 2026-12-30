import type { ImportsRecursivelyResult } from '../../repo/graph/ImportsRecursivelyResult'
import type { ReportRow } from './ReportRow'

type FileDeps = ImportsRecursivelyResult & { dependents: string[] }

const ROWS_OF: Readonly<Record<string, (printed: unknown) => ReportRow[]>> = {
  'files': toFileRows,
  'file-deps': toFileDepsRows,
  'tests-of': toFileRows,
}

/**
 * The rows of what an asked report printed as JSON.
 *
 * @throws If the name is of no asked report.
 */
export function toAskedReportRows(
  name: string,
  /** The parsed JSON that the report printed. */
  printed: unknown
): ReportRow[] {
  if (!Object.hasOwn(ROWS_OF, name)) {
    throw new Error(`${name} is no asked report.`)
  }
  return ROWS_OF[name](printed)
}

// The casts hold: each is given what its own report printed
function toFileRows(printed: unknown): ReportRow[] {
  return (printed as string[]).map((file) => {
    return { file }
  })
}

function toFileDepsRows(printed: unknown): ReportRow[] {
  const { filepaths, dependents, recursive, local } = printed as FileDeps
  const plain = (relation: string, name: string) => {
    return { relation, name, range: null, isTypeOnly: null, isLocal: null }
  }
  return [
    ...filepaths.map((name) => {
      return plain('imports', name)
    }),
    ...dependents.map((name) => {
      return plain('dependent', name)
    }),
    ...Object.entries(recursive.external).map(([name, range]) => {
      const isTypeOnly = recursive.typeOnly.includes(name)
      const isLocal = Object.hasOwn(local.external, name)
      return { relation: 'external', name, range: range || null, isTypeOnly, isLocal }
    }),
    ...recursive.builtin.map((name) => {
      return { ...plain('node', name), isLocal: local.builtin.includes(name) }
    }),
    ...recursive.internal.map((name) => {
      return { ...plain('internal', name), isLocal: local.internal.includes(name) }
    }),
  ]
}
