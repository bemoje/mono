import type { ICruiseOptions } from 'dependency-cruiser'

/** What dependency-cruiser is asked to read (`cruiseImports`): plain data, as it is sent to a worker thread. */
export interface CruiseRequest {
  /** The files and directories to start from, relative to `options.baseDir`. */
  entries: string[]
  /** The options of dependency-cruiser. */
  options: ICruiseOptions
  /** The tsconfig.json whose compiler options the imports are resolved with, if any. */
  tsConfigPath?: string
}
