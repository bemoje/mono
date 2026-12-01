const START = '<!-- EXPORTS_START -->'
const END = '<!-- EXPORTS_END -->'

/**
 * Puts the list of a lib's exports into its README, in place of what is between the two markers
 * `<!-- EXPORTS_START -->` and `<!-- EXPORTS_END -->`, with an empty line before and after it.
 *
 * @param name - What the README is called in the error.
 * @throws {Error} If a marker is missing, or the end marker comes before the start marker.
 */
export function spliceReadmeExports(readme: string, exportLines: string[], name: string): string {
  const lines = readme.split('\n')
  const start = lines.indexOf(START)
  const end = lines.indexOf(END)
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`${START} and ${END}, in that order, are not both in ${name}`)
  }
  lines.splice(start + 1, end - start - 1, '', ...exportLines, '')
  return lines.join('\n')
}
