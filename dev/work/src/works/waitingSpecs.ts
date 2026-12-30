import type { RunGit } from '../git/runGit'
import { STATE_DIRECTORY } from '../stateDirectory'
import { filesUnder } from '../filesUnder'
import fs from 'node:fs'
import path from 'node:path'
import { readPaperFile } from './paperJudging'

/** Where a spec is written until its work is opened, from the main checkout. */
export const SPECS_DIRECTORY = `${STATE_DIRECTORY}/specs`

/** A spec that no work was opened from yet. */
export type WaitingSpec = {
  /** From the main checkout, with `/`. */
  readonly path: string
  readonly title: string
  /** When its file was made: ISO. */
  readonly writtenAt: string
}

const TITLE_LINE_PATTERN = /^# (.+?)\s*$/m

/** The title of a spec: its first heading of the first level, or none. */
export function specTitleIn(text: string): string | undefined {
  return TITLE_LINE_PATTERN.exec(text)?.[1]
}

/** The paths of the specs that wait, from the main checkout with `/`: opening its work moves a spec away. */
export function waitingSpecPaths(mainCheckout: string): string[] {
  return filesUnder(path.join(mainCheckout, SPECS_DIRECTORY)).flatMap((file) => {
    return file.endsWith('.md') ? [path.relative(mainCheckout, file).replaceAll('\\', '/')] : []
  })
}

/** The specs that wait; one that cannot be read is named by its file. */
export function readWaitingSpecs(mainCheckout: string, run: RunGit): WaitingSpec[] {
  return waitingSpecPaths(mainCheckout).flatMap((file) => {
    const read = readPaperFile(mainCheckout, file, { directory: SPECS_DIRECTORY, run })
    const stats = fs.statSync(path.join(mainCheckout, file), { throwIfNoEntry: false })
    if (!stats || ('refused' in read && read.refused === 'hidden')) {
      return []
    }
    const title = 'text' in read ? specTitleIn(read.text) : undefined
    // Some file systems keep no time of birth: it is 0 there
    const writtenAt = new Date(stats.birthtimeMs || stats.mtimeMs).toISOString()
    return [{ path: file, title: title ?? path.posix.basename(file), writtenAt }]
  })
}
