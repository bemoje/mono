import { describe } from 'vitest'
import { dottedExtension } from '../../src/util/dottedExtension'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(dottedExtension.name, () => {
  it('should put the dot before an extension without one, also after each !', () => {
    expect(['ts', '!json', '!!x', 'd.ts', '!d.ts', 'JSON'].map(dottedExtension)).toEqual([
      '.ts',
      '!.json',
      '!!.x',
      '.d.ts',
      '!.d.ts',
      '.JSON',
    ])
  })

  it('should leave one with its dot, and what is no extension', () => {
    const kept = ['.ts', '!.json', '.d.ts', '', '.', '!', '!.', '..']
    expect(kept.map(dottedExtension)).toEqual(kept)
  })

  it('should leave what it has made', () => {
    expect(dottedExtension(dottedExtension('!ts'))).toBe('!.ts')
  })
})
