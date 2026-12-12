import type { Config } from '../../config'
import type { PathFilter } from './PathFilter'

/** A build of the index while it runs: what it goes by, and what it has found so far. */
export type IndexBuild = {
  config: Config
  /** which directories and files are indexed: what a `PathFilter` tells, so a test gives one of its own */
  filter: Pick<PathFilter, 'dir' | 'file'>
  /** is told how far the build is, what is ignored and what could not be read */
  log: (line: string) => void
  /** the paths of the files found so far: every walk adds to it */
  fspaths: string[]
  /** how many files have each extension, lower case: `''` for those without one. Only when they are counted */
  fileExtensions?: Record<string, number>
}
