import { STYLE_CODE } from './STYLE_CODE'

const ELLIPSIS = ' ...'

// by code point: half of a pair is no character, and cannot be percent-encoded
const STYLE_CODE_OR_CHARACTER = new RegExp(`${STYLE_CODE.source}|.`, 'gsu')

/**
 * The line cut to `width`, the ellipsis included: `'some info ab ...'`. The style codes are all kept, so a style that
 * is cut still ends.
 */
export function truncateLine(line: string, width: number, displayWidth: (text: string) => number): string {
  if (displayWidth(line) <= width) {
    return line
  }
  const isStyleCode = (token: string) => {
    return displayWidth(token) === 0
  }
  // it matches: the line is longer than the width
  const tokens = line.match(STYLE_CODE_OR_CHARACTER)!
  let room = width - ELLIPSIS.length
  const cut = tokens.findIndex((token) => {
    room -= displayWidth(token)
    return room < 0
  })
  const head = tokens.slice(0, cut)
  // the text before the ellipsis ends in a character that is not whitespace
  let end = head.length
  while (end > 0 && (isStyleCode(head[end - 1]) || /\s/.test(head[end - 1]))) {
    end--
  }
  const codesAfter = [...head.slice(end), ...tokens.slice(cut)].filter(isStyleCode)
  return head.slice(0, end).join('') + ELLIPSIS + codesAfter.join('')
}
