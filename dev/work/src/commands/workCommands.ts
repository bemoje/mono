import type { RecordingContext } from './recordingContext'
import { SPECS_DIRECTORY } from '../works/waitingSpecs'
import type { Work } from '../works/works'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { located } from '../works/workDirectories'
import { newSpecText } from '../works/specText'
import { requireOneOpenWork } from '../works/works'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { timestampedFileName } from '../works/workNames'
import { titleSlug } from '../works/workNames'
import { toError } from '@bemoje/fn/toError'
import { worksOf } from '../works/works'

/**
 * Writes a new spec, named by its title, where specs wait for their work to be opened: its table of contents, its
 * title, and the lines of the least a definition is, to fill in. Gives its path, from the main checkout.
 *
 * @throws When the title names nothing, a spec of that name is there already, or specs are behind a link that leads out
 *   of the main checkout.
 */
export function writeNewSpec(mainCheckout: string, title: string): string {
  const slug = titleSlug(title)
  if (!slug) {
    throw new Error(`the title "${title}" has no letter or digit to name the spec by`)
  }
  const file = `${SPECS_DIRECTORY}/${slug}.md`
  fs.mkdirSync(resolveWritable(mainCheckout, SPECS_DIRECTORY), { recursive: true })
  try {
    fs.writeFileSync(resolveWritable(mainCheckout, file), newSpecText(title), { flag: 'wx' })
  } catch (error) {
    if (isFileSystemError(error) && error.code === 'EEXIST') {
      throw new Error(`${file} is there already: write in it, or give another title`, { cause: error })
    }
    throw toError(error)
  }
  return file
}

/** The lines that show a work with all its names. */
export function workNameLines(work: Work): string[] {
  return [
    `${work.handle}: ${work.title}${work.closed ? ` (closed: ${work.closed.outcome})` : ''}`,
    `  directory: ${work.directory}`,
    `  a commit of it ends with the lines: Work: ${work.handle}, and Subtask: N of its subtask`,
    `  a sub agent's brief begins with the line: Work: ${work.handle}.<role> (subtask-N for a subtask, plan for its plan)`,
  ]
}

/**
 * The path of a new paper of a work, from the main checkout: its directories made, not the file, its name stamped with
 * the time so that the papers sort in the order made.
 */
export function makePaperDirectoryAndPath(
  context: RecordingContext,
  asked: {
    readonly name: string
    readonly work?: string
    /** Milliseconds since 1970. */
    readonly now?: number
  }
): string {
  const { directory } = located(context.mainCheckout, requireOneOpenWork(worksOf(context.events), asked.work))
  fs.mkdirSync(resolveWritable(context.mainCheckout, directory), { recursive: true })
  return `${directory}/${timestampedFileName(asked.name, asked.now ?? Date.now())}`
}
