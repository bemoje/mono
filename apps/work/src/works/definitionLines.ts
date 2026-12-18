/** The lines of a work's definition in its spec, `### Subtask N: <title> (<kind>, <model>)`, and nothing more. */

/** A `### Subtask N: ...` line: its number, and what follows the colon. */
export type DefinitionLine = { readonly n: number; readonly rest: string }

const FENCE_LINE_PATTERN = /^ {0,3}(`{3,}|~{3,})(.*)$/
const SUBTASK_HEADING_PATTERN = /^### Subtask (\d+): (.*?)\s*$/

type Fence = { readonly char: string; readonly length: number }

/** The `### Subtask N: ...` lines of a Markdown text, wherever they stand but inside a fenced code block. */
export function definitionLines(markdown: string): DefinitionLine[] {
  return linesOutsideFences(markdown).flatMap((line) => {
    const heading = SUBTASK_HEADING_PATTERN.exec(line)
    return heading ? [{ n: Number(heading[1]), rest: heading[2] ?? '' }] : []
  })
}

/** The lines of a Markdown text that are not of a fenced code block, its fences' own lines left out too. */
export function linesOutsideFences(markdown: string): string[] {
  const lines: string[] = []
  let openFence: Fence | undefined
  for (const line of markdown.split(/\r?\n/)) {
    if (openFence) {
      openFence = closesFence(line, openFence) ? undefined : openFence
      continue
    }
    openFence = fenceOf(line)
    if (!openFence) {
      lines.push(line)
    }
  }
  return lines
}

/** The fence a line opens or closes: its character and how many of them, with what follows them on the line. */
function fenceOf(line: string): (Fence & { readonly rest: string }) | undefined {
  const marker = FENCE_LINE_PATTERN.exec(line)
  const run = marker?.[1]
  return run ? { char: run.charAt(0), length: run.length, rest: marker[2] ?? '' } : undefined
}

/** Whether a line closes the open fence: the same character, at least as many, and nothing after them. */
function closesFence(line: string, open: Fence): boolean {
  const marker = fenceOf(line)
  return marker !== undefined && marker.char === open.char && marker.length >= open.length && !marker.rest.trim()
}
