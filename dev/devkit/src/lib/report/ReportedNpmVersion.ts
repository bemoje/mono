/** A row of the report of the versions on npm: a published workspace, its version here and the latest on npm. */
export type ReportedNpmVersion = {
  name: string
  version: string
  /** Undefined when npm has no such package. */
  npm: string | undefined
  status: 'same' | 'ahead' | 'behind' | 'not on npm'
}
