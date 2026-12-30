import repo from '../../../../../repo.config.ts'

/** The file of a stored or slow report, from the root. */
export function storedReportPath(name: string): string {
  return `${repo.root.reports}/${name}.json`
}
