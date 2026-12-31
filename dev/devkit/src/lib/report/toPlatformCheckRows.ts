import type { ConfigProblem } from '../../repo/config/ConfigProblem'
import type { ReportRow } from './ReportRow'
import type { checkPlatforms } from '../platform/checkPlatforms'
import { describeNodeTies } from '../platform/describeNodeTies'

/** One row a finding of the platform check. A lib that declares no platform is one that is no failure. */
export function toPlatformCheckRows({
  invalid,
  ofFiles,
  publicDev,
  tiesOf,
  failing,
  undeclared,
}: Awaited<ReturnType<typeof checkPlatforms>>): ReportRow[] {
  const ofProblems = (about: string, problems: readonly ConfigProblem[]) => {
    return problems.map(({ file, message }) => {
      return { about, subject: file, isFailure: true, message }
    })
  }
  const ofLibs = (libs: readonly string[], { isFailure }: { isFailure: boolean }) => {
    return libs.map((lib) => {
      const ties = describeNodeTies(tiesOf.get(lib)!).map((line) => {
        return line.trim()
      })
      const message = ties.join('; ') || 'declares no platform, and can be declared neutral'
      return { about: 'platform', subject: lib, isFailure, message }
    })
  }
  return [
    ...ofProblems('config', invalid),
    ...ofProblems('files', ofFiles),
    ...ofProblems('private', publicDev),
    ...ofLibs(failing, { isFailure: true }),
    ...ofLibs(undeclared, { isFailure: false }),
  ]
}
