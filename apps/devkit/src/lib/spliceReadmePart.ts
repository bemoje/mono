/**
 * The tags of a generated part of a README, as comments: `<!-- NAME_START generated, overwritten -->` and
 * `<!-- NAME_END -->`.
 */
export function readmePartTags(name: string): [start: string, end: string] {
  return [`<!-- ${name}_START generated, overwritten -->`, `<!-- ${name}_END -->`]
}

/**
 * Puts `content` into a README in place of what is between the tags of the part `name` (`readmePartTags`), and nothing
 * else of it changes. A part is a block, with an empty line before and after it, or, when its tags stand in one line,
 * a part of that line.
 *
 * @param file - What the README is called in the error.
 * @throws {Error} If a tag is missing, or the end tag comes before the start tag, or `content` has more than one line
 * where the part is in a line.
 */
export function spliceReadmePart(readme: string, name: string, content: string, file: string): string {
  const [startTag, endTag] = readmePartTags(name)
  const start = readme.indexOf(startTag)
  if (start === -1) {
    throw new Error(`${startTag} is not in ${file}`)
  }
  const contentStart = start + startTag.length
  const end = readme.indexOf(endTag, contentStart)
  if (end === -1) {
    throw new Error(`${endTag} is not in ${file}, after ${startTag}`)
  }
  const isBlock = readme.slice(contentStart, end).includes('\n')
  if (!isBlock && content.includes('\n')) {
    throw new Error(`${startTag} and ${endTag} are in one line of ${file}, and the content has more than one line`)
  }
  return readme.slice(0, contentStart) + (isBlock ? `\n\n${content}\n\n` : content) + readme.slice(end)
}
