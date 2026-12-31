import type { ReadGit } from '../../src/git/readGit'
import type { SiteHow } from '../../src/server/siteParts'
import { NO_MEMORY } from '../../src/server/pageMemory'
import { SPEC_FILE_NAME } from '../../src/works/workNames'
import { directoryOfHandle } from '../../src/works/workNames'
import { gitSaying } from './fixtures'
import { newEvent } from './fixtures'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeEvents } from './tempRepo'
import { writeFileIn } from './tempRepo'

/** When the pages of these tests are asked for. */
export const PAGE_NOW = Date.parse('2026-12-13T12:00:00Z')
/** When their works were opened. */
export const PAGE_OPENED_AT = '2026-12-13T10:00:00Z'

/** Opens a work whose spec has the given `### Subtask` lines, each from its number on. */
export function openSeededWork(mainCheckout: string, handle: string, ...subtasks: string[]): void {
  const spec = [
    `# ${handle}`,
    ...subtasks.map((line) => {
      return `### Subtask ${line}`
    }),
  ].join('\n\n')
  writeFileIn(mainCheckout, `${directoryOfHandle(PAGE_OPENED_AT, handle)}/${SPEC_FILE_NAME}`, `${spec}\n`)
  writeEvents(mainCheckout, PAGE_OPENED_AT, newEvent('work-opened', { work: handle, title: handle }))
}

/** Saves a run of a gate going on, in the worktree of a work, or in the main checkout when none is named. */
export function saveRunningGate(mainCheckout: string, startedAt: string, handle?: string): number {
  const checkout = handle ? worktreePathOf(mainCheckout, handle) : mainCheckout
  const start = { gate: 'prepush', branch: handle ?? 'dev', checkout, pid: 1, startedAt } as const
  return saveGateStartAndPrune(mainCheckout, start, isAlive)
}

/** Every process of a test is alive. */
const isAlive = () => {
  return true
}

/** How a page is asked for at `PAGE_NOW`, every process alive, with nothing kept. */
export function pageHow(readGit: ReadGit): SiteHow {
  return { run: gitSaying(), readGit, memory: NO_MEMORY, now: PAGE_NOW, isAlive }
}
