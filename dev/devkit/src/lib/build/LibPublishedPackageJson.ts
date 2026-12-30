/** The package.json that a lib is published with, and what was found while writing it. */
export interface LibPublishedPackageJson {
  /** The package.json to publish. */
  packageJson: Record<string, unknown>
  /** What the built files import that is neither a dependency of the lib, a peer dependency, nor in the root's dependencies. */
  unlisted: string[]
}
