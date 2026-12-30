/** A `### Subtask N: ...` line: its number, and what follows the colon. */
export type DefinitionLine = { readonly n: number; readonly rest: string }

const FENCE_LINE_PATTERN = /^ {0,3}(`{3,}|~{3,})(.*)$/
const SUBTASK_HEADING_PATTERN = /^### Subtask (\d+): (.*?)\s*$/

type Fence = { readonly char: string; readonly length: number }

/** The `### Subtask N: ...` lines of a Markdown text, wherever they stand but inside a fenced code block. */
export function definitionLines(markdown: string): DefinitionLine[] {
  return linesOutsideFences(markdown).flatMap(({ text }) => {
    const heading = SUBTASK_HEADING_PATTERN.exec(text)
    return heading ? [{ n: Number(heading[1]), rest: heading[2] ?? '' }] : []
  })
}

/**
 * The lines of a Markdown text outside fenced code blocks, each with its index among all its lines; those of the fences
 * themselves are left out too.
 */
export function linesOutsideFences(markdown: string): { readonly text: string; readonly index: number }[] {
  const lines: { readonly text: string; readonly index: number }[] = []
  let openFence: Fence | undefined
  for (const [index, text] of markdown.split(/\r?\n/).entries()) {
    if (openFence) {
      openFence = closesFence(text, openFence) ? undefined : openFence
      continue
    }
    openFence = fenceOf(text)
    if (!openFence) {
      lines.push({ text, index })
    }
  }
  return lines
}

function fenceOf(line: string): (Fence & { readonly rest: string }) | undefined {
  const marker = FENCE_LINE_PATTERN.exec(line)
  const run = marker?.[1]
  return run ? { char: run.charAt(0), length: run.length, rest: marker[2] ?? '' } : undefined
}

// As Markdown has it: closed by the same character, at least as many of them,
// with nothing after them
function closesFence(line: string, open: Fence): boolean {
  const marker = fenceOf(line)
  return marker !== undefined && marker.char === open.char && marker.length >= open.length && !marker.rest.trim()
}
