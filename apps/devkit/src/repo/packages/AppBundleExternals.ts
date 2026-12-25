import type { ConfigProblem } from '../config/ConfigProblem'

/** What `getAppBundleExternals` returns. */
export interface AppBundleExternals {
  /** The dependencies that stay outside the bundle, installed beside it: the published package lists them. */
  external: string[]
  /** What goes into the bundle although bundlers leave out the dependencies of a package.json by themselves. */
  noExternal: string[]
  /** The names of `external` that are left out, because they cannot be external, each with why. */
  problems: ConfigProblem[]
}
