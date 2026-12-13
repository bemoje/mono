import type { RunNote } from '../types/RunNote'

/**
 * The writes that notes tell of, in words, a part for each writer in the order first noted, joined by `; `:
 * `prettier wrote src/a.ts and 2 more`, and with `withReaders` `prettier wrote src/a.ts after eslint, test read it`.
 */
export default function describeWrites(notes: readonly RunNote[], withReaders = false): string {
  const byWriter = new Map<string, { files: Set<string>; readers: Set<string> }>()
  for (const { writer, file, reader } of notes) {
    const writes = byWriter.get(writer) ?? { files: new Set(), readers: new Set() }
    writes.files.add(file)
    writes.readers.add(reader)
    byWriter.set(writer, writes)
  }
  return [...byWriter]
    .map(([writer, { files, readers }]) => {
      const [first, ...more] = files
      const written = `${writer} wrote ${first}${more.length > 0 ? ` and ${more.length} more` : ''}`
      return withReaders
        ? `${written} after ${[...readers].join(', ')} read ${more.length > 0 ? 'them' : 'it'}`
        : written
    })
    .join('; ')
}
