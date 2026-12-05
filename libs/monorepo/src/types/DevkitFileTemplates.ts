/**
 * The templates of the files that devkit writes for a new lib (`dk create-libs-workspace`), with `{{libraryName}}`
 * where the lib's name goes: a text file as the array of its lines, a JSON file as the value it holds. Each one that
 * devkit has built in has the path of its file in the lib.
 */
export type DevkitFileTemplates = {
  /** package.json, with `{{libraryName}}` for its name. */
  readonly packageJson: Record<string, unknown>
  /** tsup.config.mjs. */
  readonly tsup: string[]
  /** README.md, with `{{libraryName}}`, and the markers that the task readme writes the lib's exports between. */
  readonly readmeMd: string[]
  /** tsconfig.json. */
  readonly tsconfigJson: Record<string, unknown>
  /** src/index.ts, which the task index-ts rewrites. */
  readonly indexTs: string[]
}
