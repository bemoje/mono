import type { ConfigProblem } from '../config/ConfigProblem'

/** What stays outside the bundle of an app and what goes into it. */
export interface AppBundleExternals {
  /** The dependencies that stay outside the bundle, installed beside it: the published package lists them. */
  external: string[]
  /** What goes into the bundle although bundlers leave out the dependencies of a package.json by themselves. */
  noExternal: string[]
  /** The names asked to be external that are left out, because they cannot be, each with why. */
  problems: ConfigProblem[]
}
