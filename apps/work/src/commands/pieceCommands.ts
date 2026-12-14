/** The commands of a piece of work: open, close, find, and the path of a new paper. */
import { AlreadySettledError } from '../events/settlement'
import type { RunGit } from '../git/runGit'
import type { RecordingContext } from './recordingContext'
import type { WorkEvent } from '../events/workEvent'
import type { PieceOutcome } from '../events/workEvent'
import type { Piece } from '../pieces/pieces'
import type { PieceStage } from '../pieces/pieceStage'
import { appendEvents } from '../database/eventsTable'
import { piecesNamedBy } from '../pieces/pieces'
import fs from 'node:fs'
import { movePieceFolderToDone } from '../pieces/pieceFolders'
import { requireOneOpenPiece } from '../pieces/pieces'
import path from 'node:path'
import { locatedPiece } from '../pieces/pieceFolders'
import { piecesOf } from '../pieces/pieces'
import { BLANK_TASK_HEADING } from '../pieces/planTasks'
import { runGit } from '../git/runGit'
import { settlementOf } from '../events/settlement'
import { timestampedFileName } from '../pieces/pieceNames'
import { takePieceNumber } from '../database/pieceNumbers'
import { titleSlug } from '../pieces/pieceNames'
import { toError } from '@bemoje/object/toError'
import { shownPiece } from '../pieces/papers'
import { pieceHandle } from '../pieces/pieceNames'
import { gatherStatus } from '../status/gatherStatus'
import { owedNext } from '../pieces/pieceStage'

export type OpenPieceOptions = {
  readonly title: string
  /** The words of `--tasks`, each a number or numbers with commas: `['7', '8']`, `['7,8']`. */
  readonly tasks?: readonly string[]
}

/** The reviews a new piece's definition has: none unless given. */
export type PieceReviews = { readonly claudeReview?: boolean; readonly ownerReview?: boolean }

/** The numbers of `--tasks 7 8` or `--tasks 7,8`. Throws on a word that is no whole number above zero. */
function parseTaskNumbers(words: readonly string[]): number[] {
  return words
    .flatMap((word) => {
      return word.split(',')
    })
    .filter(Boolean)
    .map((word) => {
      const number = Number(word)
      if (!Number.isInteger(number) || number < 1) {
        throw new Error(`--tasks takes the numbers of the plan's tasks, not "${word}"`)
      }
      return number
    })
}

/**
 * Opens a piece of work: takes its number, records `work-opened`, and gives the piece with every name. Its papers are
 * made in its folder (`yarn work file`).
 *
 * @throws {Error} When its title names nothing.
 */
export function openPiece(context: RecordingContext, options: OpenPieceOptions): Piece {
  const tasks = parseTaskNumbers(options.tasks ?? [])
  if (!titleSlug(options.title)) {
    // Before a number is taken for it
    throw new Error(`the title "${options.title}" has no letter or digit to name the work by`)
  }
  const handle = pieceHandle(takePieceNumber(context.mainCheckout), options.title)
  const written = appendEvents(context.mainCheckout, [
    {
      type: 'work-opened',
      by: context.by,
      work: handle,
      title: options.title,
      ...(tasks.length > 0 ? { tasks } : {}),
    },
  ])
  // The event just written is the piece
  return piecesOf(written)[0]!
}

/** Opens a piece and writes its plan paper with the head to fill in: what `yarn work open` and the site's Open a piece both do. */
export function openPieceWithPlan(context: RecordingContext, options: OpenPieceOptions & PieceReviews): Piece {
  return writeBlankPlan(context.mainCheckout, openPiece(context, options), options)
}

/**
 * Writes a new piece's plan paper, the head of its definition to fill in: a line of each review given, none of one not
 * given, as a review is never the default; a task's line. Gives the piece with it.
 */
function writeBlankPlan(mainCheckout: string, piece: Piece, reviews: PieceReviews): Piece {
  const plan = `${piece.folder}/${timestampedFileName('plan.md', Date.now())}`
  const reviewLines = [
    ...(reviews.claudeReview ? ['- Claude review: yes'] : []),
    ...(reviews.ownerReview ? ['- Owner review: yes'] : []),
  ]
  const head = [
    `# ${piece.title}`,
    '',
    ...reviewLines,
    ...(reviewLines.length > 0 ? [''] : []),
    BLANK_TASK_HEADING,
    '',
  ]
  fs.mkdirSync(path.join(mainCheckout, piece.folder), { recursive: true })
  fs.writeFileSync(path.join(mainCheckout, plan), head.join('\n'))
  return { ...piece, plan }
}

/**
 * Throws unless the one open piece `word` names has done every stage of its definition: what it owes next is said.
 *
 * @throws {Error} When it is not ready to close, or `word` names no open piece or several.
 */
export function requireReadyToClose(
  context: RecordingContext,
  word: string | undefined,
  run: RunGit = runGit
): void {
  const { handle } = requireOneOpenPiece(piecesOf(context.events), word)
  // No laws: they decide nothing of a piece's stage, and a broken law book does not stop this
  const status = gatherStatus(context.mainCheckout, { run, laws: [] }).pieces.find((one) => {
    return one.piece.handle === handle
  })
  const stage: PieceStage = status?.stage ?? { kind: 'no-definition', problems: ['it is not found'] }
  if (stage.kind !== 'ready-to-close') {
    throw new Error(
      `${handle} is not done; it owes ${owedNext(stage, handle)}. yarn work close --given-up closes it all the same`
    )
  }
}

/**
 * Closes the one open piece `word` names (the only open one when no word is given): records `work-closed` and,
 * inside the same write lock, moves its folder to `.work/.done/`. A move that fails takes the close back; a close
 * that fails to be written once the folder moved moves it back. Gives the piece closed, where its folder is now.
 *
 * @throws {AlreadySettledError} When `word` names one piece and it is closed, also by another writer at the same moment.
 * @throws {Error} When its folder cannot be moved: the piece stays open.
 */
export function closePiece(context: RecordingContext, word: string | undefined, outcome: PieceOutcome): Piece {
  const piece = requirePieceToClose(context.events, word)
  const closedAt = recordCloseAndMoveFolder(context, piece, { word, outcome })
  return locatedPiece(context.mainCheckout, { ...piece, closed: { at: closedAt, outcome } })
}

/** Records `work-closed` of `piece` and moves its folder, both or neither. Gives when it was closed. */
function recordCloseAndMoveFolder(
  context: RecordingContext,
  piece: Piece,
  asked: { readonly word: string | undefined; readonly outcome: PieceOutcome }
): string {
  const moves: (() => void)[] = []
  try {
    const event = { type: 'work-closed', by: context.by, work: piece.handle, outcome: asked.outcome } as const
    const [written] = appendEvents(context.mainCheckout, [event], {
      check: (held) => {
        requirePieceToClose(held, asked.word)
      },
      whenWritten: () => {
        moves.push(movePieceFolderToDone(context.mainCheckout, piece))
      },
    })
    // One event was given, so one is written
    return written!.at
  } catch (error) {
    for (const moveBack of moves) {
      moveBack()
    }
    throw toError(error)
  }
}

/**
 * The open piece `word` names, to close.
 *
 * @throws {AlreadySettledError} When `word` names one piece and it is closed.
 * @throws {Error} When it names no open piece, or several (`requireOneOpenPiece`).
 */
function requirePieceToClose(events: readonly WorkEvent[], word: string | undefined): Piece {
  const pieces = piecesOf(events)
  const [only, ...others] = word === undefined ? [] : piecesNamedBy(pieces, word)
  const closing =
    only && others.length === 0
      ? events.find((event) => {
          return event.type === 'work-closed' && event.work === only.handle
        })
      : undefined
  if (closing) {
    throw new AlreadySettledError(`${closing.work} was closed before`, settlementOf(closing))
  }
  return requireOneOpenPiece(pieces, word)
}

/** A piece with all its names, as the lines `open`, `close` and `find` print. */
export function pieceNameLines(piece: Piece): string[] {
  return [
    `${piece.handle}: ${piece.title}${piece.closed ? ` (closed: ${piece.closed.outcome})` : ''}`,
    `  folder: ${piece.folder}`,
    ...(piece.design ? [`  design: ${piece.design}`] : []),
    ...(piece.plan ? [`  plan: ${piece.plan}`] : []),
    `  a commit of it ends with the line: Work: ${piece.handle}`,
    `  a sub agent's brief begins with the line: Work: ${piece.handle}.<role>`,
  ]
}

/** The pieces `word` names, closed ones too; with no word, the open ones. A design or plan that is hidden is left out. */
export function shownPiecesNamedBy(
  context: RecordingContext,
  word: string | undefined,
  run: RunGit = runGit
): Piece[] {
  const pieces = piecesOf(context.events).map((piece) => {
    return shownPiece(context.mainCheckout, piece, run)
  })
  if (word !== undefined) {
    return piecesNamedBy(pieces, word)
  }
  return pieces.filter((piece) => {
    return !piece.closed
  })
}

/**
 * The path of a new paper of a piece, from the main checkout: its folders made, not the file, its name stamped with
 * the time so that the papers sort in the order made.
 *
 * @param asked.now - Milliseconds since 1970.
 */
export function makePaperFolderAndPath(
  context: RecordingContext,
  asked: { readonly name: string; readonly work?: string; readonly now?: number }
): string {
  const { folder } = locatedPiece(context.mainCheckout, requireOneOpenPiece(piecesOf(context.events), asked.work))
  fs.mkdirSync(path.join(context.mainCheckout, folder), { recursive: true })
  return `${folder}/${timestampedFileName(asked.name, asked.now ?? Date.now())}`
}
