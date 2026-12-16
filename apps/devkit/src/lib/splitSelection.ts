/**
 * The globs of the selection of a run that a tool is given: those that take files, and those that leave files out (a
 * leading `!`, taken off). Each that leaves out is also given as what is below it, as a folder is left out with its
 * files.
 */
export function splitSelection(selection: readonly string[]): { include: string[]; exclude: string[] } {
  const isExcluding = (glob: string) => {
    return glob.startsWith('!')
  }
  return {
    include: selection.filter((glob) => {
      return !isExcluding(glob)
    }),
    exclude: selection.filter(isExcluding).flatMap((glob) => {
      const left = glob.slice(1).replace(/\/$/, '')
      return left.endsWith('/**') ? [left] : [left, `${left}/**`]
    }),
  }
}
