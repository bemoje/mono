import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { numberOfHandle } from '../pieces/workNames'
import { stampedName } from '../pieces/workNames'
import { titleSlug } from '../pieces/workNames'
import { workFolder } from '../pieces/workNames'
import { workHandle } from '../pieces/workNames'
import { workOfText } from '../pieces/workNames'

describe(titleSlug.name, () => {
  it('should make lower-case words with hyphens, without accents', () => {
    expect(titleSlug('The Laws, in CLAUDE.md')).toBe('the-laws-in-claude-md')
    expect(titleSlug('Æblegrød på café, Straße')).toBe('aeblegroed-pa-cafe-strasse')
  })

  it('should keep whole words up to 30 characters, and cut a first word that is longer', () => {
    expect(titleSlug('one two three four five six seven eight')).toBe('one-two-three-four-five-six')
    expect(titleSlug('a'.repeat(40))).toBe('a'.repeat(30))
  })

  it('should leave nothing of a title with no letter or digit', () => {
    expect(titleSlug(' -- ! ')).toBe('')
  })
})

describe(workHandle.name, () => {
  it('should put the number before the words of the title', () => {
    expect(workHandle(7, 'Laws')).toBe('w-7-laws')
  })

  it('should refuse a number that is none, and a title that names nothing', () => {
    expect(() => {
      return workHandle(0, 'Laws')
    }).toThrow(/0 is not the number/)
    expect(() => {
      return workHandle(1.5, 'Laws')
    }).toThrow(/1\.5 is not the number/)
    expect(() => {
      return workHandle(7, '!!')
    }).toThrow(/no letter or digit/)
  })
})

describe(numberOfHandle.name, () => {
  it('should read the number of a handle, and none of what is no handle', () => {
    expect(numberOfHandle('w-7-laws')).toBe(7)
    expect(numberOfHandle('w-120-the-laws')).toBe(120)
    expect(numberOfHandle('w-7')).toBeUndefined()
    expect(numberOfHandle('w-0-laws')).toBeUndefined()
    expect(numberOfHandle('pr-7-laws')).toBeUndefined()
    expect(numberOfHandle('w-7-Laws')).toBeUndefined()
  })
})

describe(workFolder.name, () => {
  it('should begin with the local date the piece was opened', () => {
    const openedAt = new Date(2026, 11, 2, 9, 5).toISOString()
    expect(workFolder(openedAt, 'w-7-laws')).toBe('.work/2026-12-02-w-7-laws')
  })
})

describe(workOfText.name, () => {
  it('should read a whole line that names a piece, with its role when it has one', () => {
    expect(workOfText('Work: w-7-laws.reviewer\n\nReview the laws.')).toEqual({
      handle: 'w-7-laws',
      role: 'reviewer',
    })
    expect(workOfText('feat: laws\n\nWork: w-7-laws\r\nTask: 2')).toEqual({ handle: 'w-7-laws' })
    expect(workOfText('Work:w-7-laws  ')).toEqual({ handle: 'w-7-laws' })
  })

  it('should read nothing of a mention in a sentence, or of what is no handle', () => {
    expect(workOfText('This is for Work: w-7-laws, as said.')).toBeUndefined()
    expect(workOfText('Work: the laws')).toBeUndefined()
    expect(workOfText('work: w-7-laws')).toBeUndefined()
    expect(workOfText('')).toBeUndefined()
  })
})

describe(stampedName.name, () => {
  it('should put the time first, and make a hyphen of what a file name should not hold', () => {
    expect(stampedName(1795109614310.7, 'review notes (2).md')).toBe('1795109614310-review-notes--2-.md')
  })
})
