import type { ICruiseOptions } from 'dependency-cruiser'

/** What dependency-cruiser is asked to read: plain data, as it is sent to a worker thread. */
export interface CruiseRequest {
  /** The files and directories to start from, relative to the base directory of the options. */
  entries: string[]
  /** The options of dependency-cruiser. */
  options: ICruiseOptions
  /** The TypeScript config whose compiler options the imports are resolved with, if any. */
  tsConfigPath?: string
}
