import { REPORTS } from '@bemoje/devkit/src/lib/report/REPORTS'
import type { ReportDefinition } from '@bemoje/devkit/src/lib/report/ReportDefinition'

/** The report of that name: a name is only ever looked up, never a path. Throws when there is none. */
export function requireReport(name: string): ReportDefinition {
  const report = REPORTS.find((one) => {
    return one.name === name
  })
  if (!report) {
    throw new Error(`${JSON.stringify(name)}: there is no such report`)
  }
  return report
}
