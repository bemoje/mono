// What ends a line in an editor: not U+2028, which does in a regex
const LINE_BREAK = /\r\n|\r|\n/

/**
 * Where in the text the index is, as `line:column`, both from 1. The column counts UTF-16 code units, as an editor
 * that is given it does: a tab is one, a character outside the basic plane two. An index
 * between `\r` and `\n` is the end of their line.
 */
export function placeAt(text: string, index: number): string {
  const isInLineBreak = index > 0 && text.startsWith('\r\n', index - 1)
  const lines = text.slice(0, isInLineBreak ? index - 1 : index).split(LINE_BREAK)
  const last = lines.at(-1) ?? ''
  return `${lines.length}:${last.length + 1}`
}

/** The path with the place after it, as `path:line:column`, or alone without one. */
export function pathWithPlace(fspath: string, place: string | undefined): string {
  return place ? `${fspath}:${place}` : fspath
}
