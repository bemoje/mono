// The `|` between alternatives. Within parentheses it is of the glob itself, as
// in `@(a|b)`
const ALTERNATIVE_SEPARATOR = /\|(?![^()]*\))/

// A set of the separator or of a parenthesis is that character, and neither
const SET_OF_SEPARATING = /\[[|()]\]/g

// Stands for such a set while a glob is cut: no path has it
const SET_MARK = '\0'

/**
 * Cuts a glob at each `|` outside parentheses, which `[|]` is not: it is the character. Every piece is kept, also an
 * empty one, and one cut gives the glob alone.
 */
export function cutAtBars(glob: string): string[] {
  const sets = glob.match(SET_OF_SEPARATING) ?? []
  let restored = 0
  return glob
    .replaceAll(SET_OF_SEPARATING, SET_MARK)
    .split(ALTERNATIVE_SEPARATOR)
    .map((piece) => {
      return piece.replaceAll(SET_MARK, () => {
        return sets[restored++]
      })
    })
}
