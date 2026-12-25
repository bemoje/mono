import type { ReportedFiles } from './ReportedFiles'
import type { TestGlobs } from '../../repo/config/TestGlobs'

/** The tests, with the files that decide the result of every test, the globs of them and the files they name. */
export interface ReportedTests extends ReportedFiles {
  globs: TestGlobs
  /** The files that decide the result of every test. */
  config: string[]
}
