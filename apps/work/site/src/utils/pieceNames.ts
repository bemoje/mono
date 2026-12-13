/**
 * The names of a piece of work as the site writes them: `w-12`, its name, which is also its place (`#/w-12`), made
 * of its number; read back from its place or from its handle (`w-12-search-index`). And a commit's short sha.
 */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
import { SHORT_SHA_LENGTH } from '../../../src/pieces/commits'

/** A piece's name and place: `w-12`. */
export type PiecePlace = `w-${number}`

/** A piece's place: `w-` and a number of at most six digits. */
const PIECE_PLACE_PATTERN = /^w-[1-9]\d{0,5}$/
/** A piece's name, or its handle: the name and the words of its title (as `src/pieces/pieceNames.ts` makes it). */
const NAME_OR_HANDLE_PATTERN = /^(w-[1-9]\d*)(?:-[a-z0-9]+)*$/

/** The place of the piece of this number: `w-12`. */
export function placeOfPiece(number: number): PiecePlace {
  return `w-${number}`
}

/** A piece's name: `w-12`. */
export function pieceNameOf(piece: Pick<SitePiece, 'number'>): PiecePlace {
  return placeOfPiece(piece.number)
}

/** Whether a place is a piece's page. */
export function isPiecePlace(place: string): place is PiecePlace {
  return PIECE_PLACE_PATTERN.test(place)
}

/** The piece whose page a place is; none for another place, or a piece the data lacks. */
export function pieceOfPlace(place: string, facts: SiteFacts): SitePiece | undefined {
  return facts.pieces.find((piece) => {
    return pieceNameOf(piece) === place
  })
}

/** The piece of a handle; none for none, or a piece the data lacks. */
export function pieceOfHandle(facts: SiteFacts, handle: string | undefined): SitePiece | undefined {
  return facts.pieces.find((piece) => {
    return piece.handle === handle
  })
}

/** `w-12` of a handle such as `w-12-search-index`, or of `w-12` itself; none for what is neither. */
export function shortPieceName(handle: string | undefined): PiecePlace | '' {
  // The cast holds because the pattern's group is `w-` and a number
  return (NAME_OR_HANDLE_PATTERN.exec(handle ?? '')?.[1] ?? '') as PiecePlace | ''
}

/** A commit's hash as the site writes it. */
export function shortSha(sha: string): string {
  return sha.slice(0, SHORT_SHA_LENGTH)
}
