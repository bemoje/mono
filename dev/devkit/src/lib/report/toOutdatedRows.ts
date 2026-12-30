import type { OutdatedDependency } from '../dependencies/OutdatedDependency'
import type { ReportRow } from './ReportRow'

/** The outdated dependencies as rows, one a package. */
export function toOutdatedRows(dependencies: readonly OutdatedDependency[]): ReportRow[] {
  return dependencies.map((dependency) => {
    const { installed = null, highestAllowed = null, held = null } = dependency
    return { ...dependency, installed, highestAllowed, held }
  })
}
