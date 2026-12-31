import type { RecordingContext } from './recordingContext'
import type { RemovalHow } from './worktreeRemoval'
import type { RunYarn } from '../runYarn'
import { REAL_REMOVAL_HOW } from './worktreeRemoval'
import { SPEC_FILE_NAME } from '../works/workNames'
import type { Work } from '../works/works'
import { addWorktree } from '../git/worktrees'
import { appendEvents } from '../database/eventsTable'
import { deleteBranch } from '../git/worktrees'
import { directoryOfHandle } from '../works/workNames'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { oneBuildSpecText } from '../works/specText'
import { originNamed } from '../works/workOrigins'
import path from 'node:path'
import { readDefinition } from '../works/workDefinition'
import { removeWorktreeAndLeftovers } from './worktreeRemoval'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { runYarn } from '../runYarn'
import { specTitleIn } from '../works/waitingSpecs'
import { takeNumber } from '../database/handleNumbers'
import { titleSlug } from '../works/workNames'
import { toError } from '@bemoje/fn/toError'
import { wordsOfFailure } from '../git/runFailure'
import { workHandle } from '../works/workNames'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

/** What a work is opened from, as the options say it: a spec, or a title, a text and the model of its one build. */
export type OpenOptions = {
  /** The spec, from the directory the command runs in. */
  readonly spec?: string
  readonly title?: string
  readonly text?: string
  readonly model?: string
  /** What the work came from: a work, a task, `Q<n>` or the id of an event. */
  readonly from?: string
}

/** What opening a work is done with. */
export type OpenHow = RemovalHow & { readonly runYarn: RunYarn }

// What becomes the spec of a work once it is opened
type Opening = {
  readonly title: string
  // Puts it there, in the directory of the work, and gives the way back
  readonly putSpec: (spec: { readonly mainCheckout: string; readonly directory: string }) => () => void
}

const USAGE = 'a work is opened by --spec <file>, or by --title, --text and --model together'

/**
 * Opens a work, from its spec or by its text, noting what it came from when that is said: takes its number, makes its worktree on a branch of its own from the
 * local dev, installs there, then records the opening and inside the same write lock puts the spec into the directory
 * of the work. What fails takes back all that came before it but the number.
 *
 * @throws When the options are of neither form or of both, what they give is no definition with a title, the worktree
 *   cannot be made, what it came from is nothing known, or the spec cannot be put in its place: no work is opened then.
 */
export async function openWork(
  context: RecordingContext,
  options: OpenOptions,
  how: OpenHow = { ...REAL_REMOVAL_HOW, runYarn }
): Promise<Work> {
  const { mainCheckout } = context
  const opening = openingOf(options, mainCheckout)
  // Before a number is taken: a name that fits nothing opens no work
  const from = options.from === undefined ? undefined : originNamed(context.events, options.from)
  const handle = workHandle(takeNumber(mainCheckout, 'work'), opening.title)
  addWorktreeOrThrow(mainCheckout, handle, how)
  try {
    await installIn(worktreePathOf(mainCheckout, handle), how)
    return recordOpening(context, handle, { ...opening, ...(from ? { from } : {}) })
  } catch (error) {
    await takeWorktreeBack(mainCheckout, handle, how)
    throw toError(error)
  }
}

function openingOf(options: OpenOptions, mainCheckout: string): Opening {
  const { spec, title, text, model } = options
  const isAnyOfText = [title, text, model].some((one) => {
    return one !== undefined
  })
  if (spec !== undefined && !isAnyOfText) {
    return openingFromSpec(spec, mainCheckout)
  }
  if (spec === undefined && title !== undefined && text !== undefined && model !== undefined) {
    return openingByText({ title, text, model })
  }
  throw new Error(USAGE)
}

function openingFromSpec(specFile: string, mainCheckout: string): Opening {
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
  // Before a number is taken and a worktree made for it
  resolveRemovable(mainCheckout, spec)
  return {
    title,
    putSpec: ({ directory }) => {
      return moveSpecIntoDirectory(mainCheckout, { spec, directory })
    },
  }
}

function openingByText(asked: { readonly title: string; readonly text: string; readonly model: string }): Opening {
  const title = asked.title.trim()
  const text = oneBuildSpecText({ ...asked, title })
  if (!titleSlug(title) || specTitleIn(text) !== title) {
    throw new Error(`the title "${title}" is not one line with a letter or digit to name the work by`)
  }
  return {
    title,
    putSpec: ({ mainCheckout, directory }) => {
      return writeSpecIntoDirectory(mainCheckout, { text, directory })
    },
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

function addWorktreeOrThrow(mainCheckout: string, handle: string, how: OpenHow): void {
  try {
    addWorktree(mainCheckout, handle, how.run)
  } catch (error) {
    throw new Error(`no worktree could be made, so no work is opened: ${wordsOfFailure(error)}`, { cause: error })
  }
}

async function installIn(worktree: string, how: OpenHow): Promise<void> {
  how.say(`yarn install, in ${worktree}`)
  const { exitCode, output } = await how.runYarn(['install'], worktree)
  if (exitCode !== 0) {
    throw new Error(`yarn install failed in the new worktree, so no work is opened:\n${output}`)
  }
}

// Nothing is on it yet. What git refuses to remove is said: the reason the work
// was not opened is what is thrown.
async function takeWorktreeBack(mainCheckout: string, handle: string, how: OpenHow): Promise<void> {
  try {
    await removeWorktreeAndLeftovers(mainCheckout, handle, how)
    deleteBranch(mainCheckout, handle, how.run)
  } catch (error) {
    how.say(`The worktree or the branch ${handle} is still there: ${wordsOfFailure(error)}`)
  }
}

function recordOpening(context: RecordingContext, handle: string, opening: Opening & { from?: string }): Work {
  const { mainCheckout, by } = context
  const now = Date.now()
  const directory = directoryOfHandle(new Date(now).toISOString(), handle)
  const takeSpecBack: (() => void)[] = []
  try {
    const { title, from } = opening
    const event = { type: 'work-opened', by, work: handle, title, ...(from ? { from } : {}) } as const
    const written = appendEvents(mainCheckout, [event], {
      now,
      whenWritten: () => {
        takeSpecBack.push(opening.putSpec({ mainCheckout, directory }))
      },
    })
    // The event just written is the work
    return worksOf(written)[0]!
  } catch (error) {
    for (const takeBack of takeSpecBack) {
      takeBack()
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
  const removeNewDirectory = makeDirectory(mainCheckout, directory)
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

// As above, of a spec that was in no file
function writeSpecIntoDirectory(mainCheckout: string, spec: { text: string; directory: string }): () => void {
  const removeNewDirectory = makeDirectory(mainCheckout, spec.directory)
  const file = path.join(spec.directory, SPEC_FILE_NAME)
  try {
    fs.writeFileSync(resolveWritable(mainCheckout, file), spec.text, { flag: 'wx' })
  } catch (error) {
    removeNewDirectory()
    throw toError(error)
  }
  return () => {
    fs.rmSync(resolveRemovable(mainCheckout, file))
    removeNewDirectory()
  }
}

// Gives what removes it again, when it was made here
function makeDirectory(mainCheckout: string, dirpath: string): () => void {
  const directory = resolveRemovable(mainCheckout, dirpath)
  const isNew = !fs.existsSync(directory)
  fs.mkdirSync(directory, { recursive: true })
  return () => {
    if (isNew) {
      fs.rmdirSync(directory)
    }
  }
}
