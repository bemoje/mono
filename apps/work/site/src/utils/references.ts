/**
 * Where a name that a paper makes a link of goes. The server makes the links (`REFERENCE_PATTERN` of
 * `src/server/markdownHtml.ts`, which the site cannot import): `data-ref` holds a question's `Q12`, a law's `LAW-3`, or
 * a piece's handle.
 */
import type { Place } from '../stores/placeState'
import { shortPieceName } from './pieceNames'

const QUESTION_OR_LAW = /^(Q\d+|LAW-\d+)$/

/** Whether a name is one a paper's link may hold. */
export function isReference(name: string): boolean {
  return QUESTION_OR_LAW.test(name) || shortPieceName(name) !== ''
}

/** Where a name a paper makes a link of goes: a question in the Inbox, a law in Laws, a piece's page. */
export function placeOfReference(name: string): { readonly place: Place; readonly name: string } | undefined {
  if (name.startsWith('Q') && QUESTION_OR_LAW.test(name)) {
    return { place: 'inbox', name }
  }
  if (name.startsWith('LAW-') && QUESTION_OR_LAW.test(name)) {
    return { place: 'laws', name }
  }
  const piece = shortPieceName(name)
  return piece ? { place: piece, name: '' } : undefined
}
