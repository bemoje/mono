/**
 * Something a run tells beside what became of its tasks. `'readBeforeWritten'`: `writer` wrote `file`, which `reader`
 * had read before it in this run, as what is declared orders them; `reader` sees the change at its next run.
 */
export type RunNote = {
  readonly kind: 'readBeforeWritten'
  readonly reader: string
  readonly writer: string
  readonly file: string
}
