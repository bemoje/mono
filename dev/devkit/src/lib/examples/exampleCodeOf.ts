import { parseCode } from './parseCode'
import { shownImportOf } from './shownImportOf'

// What a reader of a TSDoc takes for the start of the next tag
const TAG_START = /(?:^|\s)@\S+/

/**
 * The code of an example file as the TSDoc of what it shows holds it: without
 * the import of that.
 *
 * @throws For code with a word that starts with `@`, as a decorator:
 * in a TSDoc the example would end there.
 */
export function exampleCodeOf(text: string): string {
  const shown = shownImportOf(parseCode(text))
  const code = (
    shown ? text.slice(0, shown.getStart()) + text.slice(shown.getEnd()).replace(/^\n/, '') : text
  ).trim()
  const tag = TAG_START.exec(code)
  if (tag) {
    throw new Error(
      `"${tag[0].trim()}" would end the example in the TSDoc it is written into, where a word that starts with @ is a tag: write the example without it.`
    )
  }
  return code
}
