import type { RunGit } from '../git/runGit'
import type { WorkContext } from './workContext'
import type { WorkOutcome } from '../events/workEvents'
import type { WorkPiece } from '../pieces/pieces'
import { appendEvents } from '../events/eventStore'
import { findPieces } from '../pieces/pieces'
/** The commands of a piece of work: open, close, find, and the path of a new paper (README, "The commands"). */
import fs from 'node:fs'
import { oneOpenPiece } from '../pieces/pieces'
import { paperProblem } from '../pieces/paperPaths'
import path from 'node:path'
import { piecesOf } from '../pieces/pieces'
import { runGit } from '../git/runGit'
import { stampedName } from '../pieces/workNames'
import { takeNextPieceNumber } from '../pieces/pieces'
import { titleSlug } from '../pieces/workNames'
import { workHandle } from '../pieces/workNames'

export type OpenWorkOptions = {
  readonly title: string
  readonly design?: string
  readonly plan?: string
  readonly tasks?: readonly string[]
}

/** The numbers of `--tasks 7 8` or `--tasks 7,8`. Throws on a word that is no whole number above zero. */
function taskNumbers(words: readonly string[]): number[] {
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
 * Opens a piece of work: takes its number, records `work-opened`, and gives the piece with every name.
 *
 * @throws {Error} When its title names nothing, or its design or plan is no file whose text may be shown.
 */
export function openWork(context: WorkContext, options: OpenWorkOptions, run: RunGit = runGit): WorkPiece {
  const tasks = taskNumbers(options.tasks ?? [])
  for (const paper of [options.design, options.plan]) {
    const problem = paper === undefined ? undefined : paperProblem(context.main, paper, run)
    if (problem) {
      throw new Error(problem)
    }
  }
  if (!titleSlug(options.title)) {
    // Before a number is taken for it
    throw new Error(`the title "${options.title}" has no letter or digit to name the work by`)
  }
  const handle = workHandle(takeNextPieceNumber(context.main), options.title)
  const written = appendEvents(context.main, [
    {
      type: 'work-opened',
      by: context.by,
      work: handle,
      title: options.title,
      ...(options.design ? { design: options.design } : {}),
      ...(options.plan ? { plan: options.plan } : {}),
      ...(tasks.length > 0 ? { tasks } : {}),
    },
  ])
  // The event just written is the piece
  return piecesOf(written)[0]!
}

/** Closes the one open piece `word` names (the only open one when no word is given): records `work-closed`. */
export function closeWork(context: WorkContext, word: string | undefined, outcome: WorkOutcome): WorkPiece {
  const piece = oneOpenPiece(piecesOf(context.events), word)
  appendEvents(context.main, [{ type: 'work-closed', by: context.by, work: piece.handle, outcome }])
  return piece
}

/** A piece with all its names, as the lines `open` and `find` print. */
export function pieceLines(piece: WorkPiece): string[] {
  return [
    `${piece.handle}: ${piece.title}${piece.closed ? ` (closed: ${piece.closed.outcome})` : ''}`,
    `  folder: ${piece.folder}`,
    ...(piece.design ? [`  design: ${piece.design}`] : []),
    ...(piece.plan ? [`  plan: ${piece.plan}`] : []),
    `  a commit of it ends with the line: Work: ${piece.handle}`,
    `  a sub agent's brief begins with the line: Work: ${piece.handle}.<role>`,
  ]
}

/** The pieces `word` names, closed ones too; with no word, the open ones. */
export function foundPieces(context: WorkContext, word: string | undefined): WorkPiece[] {
  const pieces = piecesOf(context.events)
  if (word !== undefined) {
    return findPieces(pieces, word)
  }
  return pieces.filter((piece) => {
    return !piece.closed
  })
}

/**
 * The path of a new paper of a piece, from the main checkout: its folders made, not the file, its name stamped with
 * the time so that the papers sort in the order made.
 */
export function newPaperPath(
  context: WorkContext,
  paper: { readonly name: string; readonly work?: string; readonly now?: number }
): string {
  const piece = oneOpenPiece(piecesOf(context.events), paper.work)
  fs.mkdirSync(path.join(context.main, piece.folder), { recursive: true })
  return `${piece.folder}/${stampedName(paper.now ?? Date.now(), paper.name)}`
}
