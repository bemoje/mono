/** What the rules read of a package.json. */
export type PackageJson = {
  readonly name: string | undefined
  /** Its `exports` by path, `'.'` for the index; none when it has none. */
  readonly exports: Readonly<Record<string, unknown>>
}
