/** What `createLibPublishedPackageJson` returns. */
export interface LibPublishedPackageJson {
  /** The package.json to publish. */
  packageJson: Record<string, unknown>
  /** What the built files import that is neither a dependency of the lib, a peer dependency, nor in the root's dependencies. */
  unlisted: string[]
}
