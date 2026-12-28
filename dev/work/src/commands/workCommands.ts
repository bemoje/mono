/** The commands of a work: a new spec, its opening from the spec, its names, and the path of a new paper. */
import { BLANK_SUBTASK_LINES } from '../works/workDefinition'
import type { RecordingContext } from './recordingContext'
import { SPEC_FILE_NAME } from '../works/workNames'
import { STATE_FOLDER } from '../stateFolder'
import type { Work } from '../works/works'
import { appendEvents } from '../database/eventsTable'
import { folderOfHandle } from '../works/workNames'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { located } from '../works/workFolders'
import path from 'node:path'
import { readDefinition } from '../works/workDefinition'
import { renderTOC } from '@bemoje/devkit/src/lib/readme/renderTOC'
import { requireOneOpenWork } from '../works/works'
import { takeNumber } from '../database/handleNumbers'
import { timestampedFileName } from '../works/workNames'
import { titleSlug } from '../works/workNames'
import { toError } from '@bemoje/object/toError'
import { workHandle } from '../works/workNames'
import { worksOf } from '../works/works'

/** Where a spec is written until its work is opened, from the main checkout. */
const SPECS_FOLDER = `${STATE_FOLDER}/specs`
const TITLE_LINE_PATTERN = /^# (.+?)\s*$/m

/**
 * Writes a new spec, `.work/specs/<slug>.md`: its table of contents, its title, and the lines of the least a definition
 * is, to fill in. Gives its path, from the main checkout.
 *
 * @throws {Error} When the title names nothing, or a spec of that name is there already.
 */
export function writeNewSpec(mainCheckout: string, title: string): string {
  const slug = titleSlug(title)
  if (!slug) {
    throw new Error(`the title "${title}" has no letter or digit to name the spec by`)
  }
  const file = `${SPECS_FOLDER}/${slug}.md`
  fs.mkdirSync(path.join(mainCheckout, SPECS_FOLDER), { recursive: true })
  try {
    fs.writeFileSync(path.join(mainCheckout, file), newSpecText(title), { flag: 'wx' })
  } catch (error) {
    if (isFileSystemError(error) && error.code === 'EEXIST') {
      throw new Error(`${file} is there already: write in it, or give another title`, { cause: error })
    }
    throw toError(error)
  }
  return file
}

/** A new spec's text: the table of contents of its headings, then the headings to write under and fill in. */
function newSpecText(title: string): string {
  const subtaskLines = BLANK_SUBTASK_LINES.flatMap((line) => {
    return [line, '']
  })
  const body = [`# ${title}`, '', '## Subtasks', '', ...subtaskLines].join('\n')
  return `${renderTOC(body)}\n\n${body}`
}

/**
 * Opens a work from its spec: reads its definition and title, takes its number, records `work-opened`, and inside the
 * same write lock moves the spec into its folder as `spec.md`. A move that fails takes the open back; an open that fails
 * to be written once the spec moved moves it back.
 *
 * @param specFile - The spec, from the folder the command runs in.
 * @throws {Error} When the spec cannot be read, has no title or a definition with problems (each said), or cannot be
 *   moved: no work is opened then.
 */
export function openWorkFromSpec(context: RecordingContext, specFile: string): Work {
  const spec = path.resolve(specFile)
  const text = readSpecText(spec)
  const reading = readDefinition(text)
  if ('problems' in reading) {
    throw new Error(`${specFile} defines no work:\n- ${reading.problems.join('\n- ')}`)
  }
  const title = TITLE_LINE_PATTERN.exec(text)?.[1]
  if (!title || !titleSlug(title)) {
    throw new Error(`${specFile} has no title to name the work by: its first heading is # <title>`)
  }
  const handle = workHandle(takeNumber(context.mainCheckout, 'work'), title)
  const now = Date.now()
  const folder = path.join(context.mainCheckout, folderOfHandle(new Date(now).toISOString(), handle))
  const moves: (() => void)[] = []
  try {
    const written = appendEvents(
      context.mainCheckout,
      [{ type: 'work-opened', by: context.by, work: handle, title }],
      {
        now,
        whenWritten: () => {
          moves.push(moveSpecIntoFolder(spec, folder))
        },
      }
    )
    // The event just written is the work
    return worksOf(written)[0]!
  } catch (error) {
    for (const moveBack of moves) {
      moveBack()
    }
    throw toError(error)
  }
}

/** The text of a spec. */
function readSpecText(spec: string): string {
  try {
    return fs.readFileSync(spec, 'utf8')
  } catch (error) {
    if (isFileSystemError(error)) {
      throw new Error(`the spec ${spec} cannot be read (${error.code}): yarn work spec writes one`, {
        cause: error,
      })
    }
    throw toError(error)
  }
}

/**
 * Moves the spec into the new work's folder, as `spec.md`, the folder made. Gives the way back: the spec where it was,
 * and the folder gone when it was made here. A move that fails leaves no folder it made.
 */
function moveSpecIntoFolder(spec: string, folder: string): () => void {
  const isNewFolder = !fs.existsSync(folder)
  const moved = path.join(folder, SPEC_FILE_NAME)
  const removeNewFolder = () => {
    if (isNewFolder) {
      fs.rmdirSync(folder)
    }
  }
  fs.mkdirSync(folder, { recursive: true })
  try {
    fs.renameSync(spec, moved)
  } catch (error) {
    removeNewFolder()
    throw toError(error)
  }
  return () => {
    fs.renameSync(moved, spec)
    removeNewFolder()
  }
}

/** A work with all its names, as the lines `open`, `close` and `find` print. */
export function workNameLines(work: Work): string[] {
  return [
    `${work.handle}: ${work.title}${work.closed ? ` (closed: ${work.closed.outcome})` : ''}`,
    `  folder: ${work.folder}`,
    `  a commit of it ends with the lines: Work: ${work.handle}, and Subtask: N of its subtask`,
    `  a sub agent's brief begins with the line: Work: ${work.handle}.<role> (subtask-N for a subtask, plan for its plan)`,
  ]
}

/**
 * The path of a new paper of a work, from the main checkout: its folders made, not the file, its name stamped with
 * the time so that the papers sort in the order made.
 *
 * @param asked.now - Milliseconds since 1970.
 */
export function makePaperFolderAndPath(
  context: RecordingContext,
  asked: { readonly name: string; readonly work?: string; readonly now?: number }
): string {
  const { folder } = located(context.mainCheckout, requireOneOpenWork(worksOf(context.events), asked.work))
  fs.mkdirSync(path.join(context.mainCheckout, folder), { recursive: true })
  return `${folder}/${timestampedFileName(asked.name, asked.now ?? Date.now())}`
}
