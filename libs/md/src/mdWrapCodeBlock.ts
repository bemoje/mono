import { splitLines } from './internal/splitLines'
import { trimBlankLines } from './internal/trimBlankLines'

const MIN_FENCE_LENGTH = 3

/**
 * Wraps code in a fenced Markdown code block, with a fence that no line of the code can end.
 * @throws when the language has a line break
 */
export function mdWrapCodeBlock(code: string, language: string = ''): string {
  if (/[\r\n]/.test(language)) {
    throw new Error('The language of a code block cannot have a line break.')
  }
  // CommonMark allows no backtick behind a backtick fence
  const marker = language.includes('`') ? '~' : '`'
  const lines = trimBlankLines(splitLines(code))
  const fence = marker.repeat(getFenceLength(lines, marker))
  // a space, so that the language is not read as a part of the fence
  const info = language.startsWith(marker) ? ` ${language}` : language
  return [fence + info, lines.join('\n'), fence].join('\n')
}

function getFenceLength(lines: readonly string[], marker: '`' | '~'): number {
  const innerFence = new RegExp(`^ {0,3}(${marker}{${MIN_FENCE_LENGTH},})`)
  return lines.reduce((length, line) => {
    const innerLength = innerFence.exec(line)?.[1].length ?? 0
    return Math.max(length, innerLength + 1)
  }, MIN_FENCE_LENGTH)
}
