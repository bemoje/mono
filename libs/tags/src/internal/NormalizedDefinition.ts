/** A definition of a tag in one form, whatever form it was written in. */
export type NormalizedDefinition = {
  files: string[]
  any: string[]
  all: string[]
  not: string[]
  what?: string
  /** It says none of `'files'`, `'any'`, `'all'` and `'not'`: it has no path. */
  isEmpty: boolean
}
