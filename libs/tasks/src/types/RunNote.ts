/**
 * Something a round of a run tells beside what became of its tasks. `'readBeforeWritten'`: `writer` wrote `file`, which
 * `reader` had read before it in the round, as what is declared orders them; the next round runs `reader` again.
 */
export type RunNote = {
  readonly kind: 'readBeforeWritten'
  readonly reader: string
  readonly writer: string
  readonly file: string
}
