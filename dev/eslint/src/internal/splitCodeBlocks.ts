const OPENING_FENCE = /^\s*(`{3,}(?!.*`)|~{3,})/
const CLOSING_FENCE = /^\s*(`{3,}|~{3,})$/

/**
 * Parts the lines of a comment into its text and the code in each fenced block, without the fences. An empty line
 * stands for a block in the text. A block that is not closed goes on to the end, as Markdown reads it.
 */
export function splitCodeBlocks(content: readonly string[]): { text: string[]; blocks: string[][] } {
  const text: string[] = []
  const blocks: string[][] = []
  let fence: string | undefined
  for (const line of content) {
    if (fence === undefined) {
      fence = OPENING_FENCE.exec(line)?.[1]
      if (fence === undefined) {
        text.push(line)
      } else {
        text.push('')
        blocks.push([])
      }
    } else if (CLOSING_FENCE.exec(line)?.[1]?.startsWith(fence)) {
      fence = undefined
    } else {
      blocks.at(-1)!.push(line)
    }
  }
  return { text, blocks }
}
