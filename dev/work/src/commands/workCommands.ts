import { BLANK_SUBTASK_LINES } from '../works/workDefinition'
import type { RecordingContext } from './recordingContext'
import { SPEC_FILE_NAME } from '../works/workNames'
import { SPECS_DIRECTORY } from '../works/waitingSpecs'
import type { Work } from '../works/works'
import { appendEvents } from '../database/eventsTable'
import { directoryOfHandle } from '../works/workNames'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { located } from '../works/workDirectories'
import path from 'node:path'
import { readDefinition } from '../works/workDefinition'
import { renderTOC } from '@bemoje/devkit/src/lib/readme/renderTOC'
import { requireOneOpenWork } from '../works/works'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { specTitleIn } from '../works/waitingSpecs'
import { takeNumber } from '../database/handleNumbers'
import { timestampedFileName } from '../works/workNames'
import { titleSlug } from '../works/workNames'
import { toError } from '@bemoje/fn/toError'
import { workHandle } from '../works/workNames'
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

function newSpecText(title: string): string {
  const subtaskLines = BLANK_SUBTASK_LINES.flatMap((line) => {
    return [line, '']
  })
  const body = [`# ${title}`, '', '## Subtasks', '', ...subtaskLines].join('\n')
  return `${renderTOC(body)}\n\n${body}`
}

/**
 * Opens a work from its spec: reads its definition and title, takes its number, records the opening, and inside the
 * same write lock moves the spec into the directory of the work. A move that fails takes the open back; an open that
 * fails to be written once the spec moved moves it back.
 *
 * @throws When the spec cannot be read, has no title or a definition with problems (each said), or cannot be
 *   moved, as when it is not in the main checkout or is behind a link: no work is opened then.
 */
export function openWorkFromSpec(
  context: RecordingContext,
  /** The spec, from the directory the command runs in. */
  specFile: string
): Work {
  const spec = path.resolve(specFile)
  const text = readSpecText(spec)
  const reading = readDefinition(text)
  if ('problems' in reading) {
    throw new Error(`${specFile} defines no work:\n- ${reading.problems.join('\n- ')}`)
  }
  const title = specTitleIn(text)
  if (!title || !titleSlug(title)) {
    throw new Error(`${specFile} has no title to name the work by: its first heading is # <title>`)
  }
  const handle = workHandle(takeNumber(context.mainCheckout, 'work'), title)
  const now = Date.now()
  const directory = directoryOfHandle(new Date(now).toISOString(), handle)
  const moves: (() => void)[] = []
  try {
    const written = appendEvents(
      context.mainCheckout,
      [{ type: 'work-opened', by: context.by, work: handle, title }],
      {
        now,
        whenWritten: () => {
          moves.push(moveSpecIntoDirectory(context.mainCheckout, { spec, directory }))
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

// Gives the way back: the spec where it was, and the directory gone when it was
// made here. A move that fails leaves no directory it made.
function moveSpecIntoDirectory(mainCheckout: string, paths: { spec: string; directory: string }): () => void {
  const spec = resolveRemovable(mainCheckout, paths.spec)
  const directory = resolveRemovable(mainCheckout, paths.directory)
  const moved = resolveRemovable(mainCheckout, path.join(paths.directory, SPEC_FILE_NAME))
  const isNewDirectory = !fs.existsSync(directory)
  const removeNewDirectory = () => {
    if (isNewDirectory) {
      fs.rmdirSync(directory)
    }
  }
  fs.mkdirSync(directory, { recursive: true })
  try {
    fs.renameSync(spec, moved)
  } catch (error) {
    removeNewDirectory()
    throw toError(error)
  }
  return () => {
    fs.renameSync(moved, spec)
    removeNewDirectory()
  }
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
