import { STYLE_CODE } from './STYLE_CODE'

const ELLIPSIS = ' ...'

// it matches whole code points, as half of one cannot be percent-encoded
const STYLE_CODE_OR_CHARACTER = new RegExp(`${STYLE_CODE.source}|.`, 'gsu')

/**
 * Cuts a line to `width`, with ` ...` at its end: `'some info ab ...'`. Every style code is kept, so that a style that
 * started before the cut still ends.
 */
export function truncateLine(line: string, width: number, displayWidth: (text: string) => number): string {
  if (displayWidth(line) <= width) {
    return line
  }
  const isStyleCode = (token: string) => {
    return displayWidth(token) === 0
  }
  // the pattern matches, as the line is longer than `width`
  const tokens = line.match(STYLE_CODE_OR_CHARACTER)!
  let room = width - ELLIPSIS.length
  const cut = tokens.findIndex((token) => {
    room -= displayWidth(token)
    return room < 0
  })
  const head = tokens.slice(0, cut)
  // no space is left before the ellipsis, which starts with one
  let end = head.length
  while (end > 0 && (isStyleCode(head[end - 1]) || /\s/.test(head[end - 1]))) {
    end--
  }
  const codesAfter = [...head.slice(end), ...tokens.slice(cut)].filter(isStyleCode)
  return head.slice(0, end).join('') + ELLIPSIS + codesAfter.join('')
}
