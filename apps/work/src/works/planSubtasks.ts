/**
 * A plan's subtasks and steps, read from the plan's text and written nowhere else: its `### Task N: <title>` lines and
 * the `- [ ] **Step k: <title>**` lines under them.
 */

export type PlanSubtask = {
  readonly n: number
  readonly title: string
  /** The titles of its `- [ ] **Step k: <title>**` lines, in order. */
  readonly steps: readonly string[]
}

/** The line a blank plan holds for its first subtask, to fill in: until it is, it is no subtask. */
export const BLANK_SUBTASK_HEADING = '### Task 1: <title> (<model>)'

const FENCE_LINE_PATTERN = /^ {0,3}(`{3,}|~{3,})(.*)$/
const SUBTASK_HEADING_PATTERN = /^### Task (\d+): (.*?)\s*$/
const STEP_LINE_PATTERN = /^- \[[ xX]\] \*\*Step \d+: (.*?)\*\*/

type Fence = { readonly char: string; readonly length: number }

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

/**
 * The subtasks of a plan's text: its `### Task N: <title>` lines, wherever they stand but inside a fenced code block;
 * the blank plan's line (`BLANK_SUBTASK_HEADING`) is none, nor are the steps under it.
 */
export function planSubtasks(markdown: string): PlanSubtask[] {
  const subtasks: { n: number; title: string; steps: string[] }[] = []
  let stepsOfSubtask: string[] | undefined
  for (const line of linesOutsideFences(markdown)) {
    const subtask = SUBTASK_HEADING_PATTERN.exec(line)
    if (subtask) {
      const isBlank = line.trim() === BLANK_SUBTASK_HEADING
      const read = { n: Number(subtask[1]), title: subtask[2] ?? '', steps: [] as string[] }
      stepsOfSubtask = isBlank ? undefined : read.steps
      if (!isBlank) {
        subtasks.push(read)
      }
      continue
    }
    const step = STEP_LINE_PATTERN.exec(line)
    if (step) {
      stepsOfSubtask?.push(step[1] ?? '')
    }
  }
  return subtasks
}
