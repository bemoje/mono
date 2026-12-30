/** The package that a file is in: its folder, its name and the `exports` of its package.json. */
export interface OwnPackage {
  readonly dir: string
  readonly name: string
  readonly exports: Readonly<Record<string, unknown>>
}
