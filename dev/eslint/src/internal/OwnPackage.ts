/** The package that a file is in: its directory, its name and the `exports` of its package.json. */
export type OwnPackage = {
  readonly dir: string
  readonly name: string
  readonly exports: Readonly<Record<string, unknown>>
}
