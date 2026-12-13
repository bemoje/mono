import { describe } from 'vitest'
import { describeWrites } from './describeWrites'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(describeWrites.name, () => {
  const wrote = (writer: string, file: string, reader: string) => {
    return { kind: 'readBeforeWritten' as const, reader, writer, file }
  }
  const notes = [wrote('fmt', 'a.ts', 'lint'), wrote('fmt', 'b.ts', 'spell'), wrote('fix', 'a.ts', 'fmt')]

  it('should give each writer with what it wrote', () => {
    expect(describeWrites(notes)).toBe('fmt wrote a.ts and 1 more; fix wrote a.ts')
  })

  it('should give the readers too, when asked', () => {
    expect(describeWrites(notes, true)).toBe(
      'fmt wrote a.ts and 1 more after lint, spell read them; fix wrote a.ts after fmt read it'
    )
  })
})
