/** The files an agent or a commit changed, as a pane lists them. */

/** The most files a pane lists; the rest are counted. */
export const SHOWN_FILES_MAX = 12

/** The lines added and removed in all of `files`. */
export function lineTotals(files: readonly { readonly plus: number; readonly minus: number }[]): {
  readonly plus: number
  readonly minus: number
} {
  return files.reduce(
    (sum, file) => {
      return { plus: sum.plus + file.plus, minus: sum.minus + file.minus }
    },
    { plus: 0, minus: 0 }
  )
}
