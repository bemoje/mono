import { STYLE_CODE } from './STYLE_CODE'

// style codes may come before the space that a line starts with
const INDENT = new RegExp(`^(?:${STYLE_CODE.source})*(\\s*)`)

/**
 * Breaks a line at whitespace into lines of at most `width`. Each new line starts with the indent of the original line.
 * A word that is longer than `width` stays whole.
 */
export function wrapLine(line: string, width: number, displayWidth: (text: string) => number): string[] {
  const chunks = line.match(/\s*\S+/g)
  if (!chunks) {
    return ['']
  }
  // the pattern matches every line, as the indent may be empty
  const indent = INDENT.exec(line)![1]
  const lines: string[] = []
  let current = chunks[0]
  let currentWidth = displayWidth(current)
  for (const chunk of chunks.slice(1)) {
    const chunkWidth = displayWidth(chunk)
    if (currentWidth + chunkWidth <= width) {
      current += chunk
      currentWidth += chunkWidth
    } else {
      lines.push(current)
      // the space at the break is dropped
      current = indent + chunk.trimStart()
      currentWidth = displayWidth(current)
    }
  }
  return [...lines, current]
}
