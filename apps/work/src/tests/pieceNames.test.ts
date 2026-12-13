import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { messageOf } from './helpers/assertions'
import { numberOfHandle } from '../pieces/pieceNames'
import { pieceHandle } from '../pieces/pieceNames'
import { titleSlug } from '../pieces/pieceNames'
import { workLineOf } from '../pieces/pieceNames'

describe(titleSlug.name, () => {
  it('makes lower-case words with hyphens, whole words up to 30 characters', () => {
    expect(titleSlug('Café  Ærø: the Big One!')).toBe('cafe-aeroe-the-big-one')
    expect(titleSlug('aaaaaaaaa bbbbbbbbb ccccccccc ddddddddd')).toBe('aaaaaaaaa-bbbbbbbbb-ccccccccc')
    expect(titleSlug('x'.repeat(40))).toBe('x'.repeat(30))
    expect(titleSlug('???')).toBe('')
  })
})

describe(pieceHandle.name, () => {
  it('puts the number before the words, and refuses what names nothing', () => {
    expect(pieceHandle(7, 'Laws page')).toBe('w-7-laws-page')
    expect(messageOf(pieceHandle, 0, 'a')).toContain('not the number')
    expect(messageOf(pieceHandle, 1, '!!')).toContain('no letter or digit')
  })
})

describe(numberOfHandle.name, () => {
  it('reads the number of a handle, and none of what is no handle', () => {
    expect([numberOfHandle('w-12-x-y'), numberOfHandle('w-x'), numberOfHandle('w-0-x')]).toEqual([
      12,
      undefined,
      undefined,
    ])
  })
})

describe(workLineOf.name, () => {
  it('reads a whole line that names a piece with its role, and nothing of a mention in a sentence', () => {
    expect(workLineOf('Do it.\nWork: w-3-a.reviewer\n')).toEqual({ handle: 'w-3-a', role: 'reviewer' })
    expect(workLineOf('see Work: w-3-a for more')).toBeUndefined()
    expect(workLineOf('Work: laws')).toBeUndefined()
  })
})
