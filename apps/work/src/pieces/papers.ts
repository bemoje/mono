/**
 * A piece's papers: the paths they may be at, its design and plan among them, and the piece with no design or plan
 * that is hidden. Which path is a paper and its text: ./paperJudging.ts.
 */
import type { Piece } from './pieces'
import type { RunGit } from '../git/runGit'
import fs from 'node:fs'
import { hiddenPaperReason } from './paperJudging'
import path from 'node:path'
import { locatedPiece } from './pieceFolders'

/** A paper of a piece that is not hidden. */
export type Paper = {
  readonly name: string
  /** From the main checkout. */
  readonly path: string
  /** None when it cannot be read: too large, not text, not there. */
  readonly text?: string
  /** Why its text is not given: `is not text`; none when it is. */
  readonly unreadable?: string
  /** None when it is not there. */
  readonly bytes?: number
}

/** The piece where its folder is now, with no design or plan that is hidden. */
export function shownPiece(mainCheckout: string, piece: Piece, run: RunGit): Piece {
  const located = locatedPiece(mainCheckout, piece)
  const { design, plan, ...rest } = located
  const isShown = (file: string | undefined): file is string => {
    return (
      file !== undefined && hiddenPaperReason(mainCheckout, file, { folder: located.folder, run }) === undefined
    )
  }
  return { ...rest, ...(isShown(design) ? { design } : {}), ...(isShown(plan) ? { plan } : {}) }
}

/** The paths a piece's papers may be at: its design and its plan, then the files of its folder, the newest first. */
export function paperPathsOf(mainCheckout: string, piece: Piece): string[] {
  const named = [piece.design, piece.plan].filter((file) => {
    return file !== undefined
  })
  return [...new Set([...named, ...filesOfFolder(mainCheckout, piece.folder)])]
}

/** The files under a piece's folder, from the main checkout with `/`, the newest name first; none when it is not there. */
function filesOfFolder(mainCheckout: string, folder: string): string[] {
  const dirpath = path.join(mainCheckout, folder)
  if (!fs.existsSync(dirpath)) {
    return []
  }
  return fs
    .readdirSync(dirpath, { recursive: true, withFileTypes: true })
    .filter((entry) => {
      return entry.isFile()
    })
    .map((entry) => {
      return path.relative(mainCheckout, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/')
    })
    .sort((a, b) => {
      return path.basename(b).localeCompare(path.basename(a))
    })
}

/**
 * A piece's design and plan: the path its event names, else the newest `*-design.md` / `*-plan.md` of `paths`.
 *
 * @param paths - Newest first, as `paperPathsOf` gives them.
 */
export function designAndPlanOf(
  piece: Piece,
  paths: readonly string[]
): { readonly design?: string; readonly plan?: string } {
  const newestOfKind = (kind: 'design' | 'plan') => {
    return paths.find((file) => {
      return new RegExp(`(?:^|-)${kind}\\.md$`, 'i').test(path.basename(file))
    })
  }
  const design = piece.design ?? newestOfKind('design')
  const plan = piece.plan ?? newestOfKind('plan')
  return { ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}
