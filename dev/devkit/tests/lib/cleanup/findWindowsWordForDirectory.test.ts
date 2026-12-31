import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWindowsWordForDirectory } from '../../../src/lib/cleanup/findWindowsWordForDirectory'
import { it } from 'vitest'

// From parts, so that this file passes the guard
const WORD = ['fol', 'der'].join('')
const CAPITALIZED = ['Fol', 'der'].join('')

describe(findWindowsWordForDirectory.name, () => {
  it('should name the file and the line of a use in a text', () => {
    const text = `a directory\nthe ${WORD}\nnone\nget${CAPITALIZED}Path`
    expect(findWindowsWordForDirectory([{ file: 'a.ts', text }])).toEqual(['a.ts:2', 'a.ts:4'])
  })

  it('should name a file that holds the word in its path', () => {
    const files = [{ file: `src/get${CAPITALIZED}.ts`, text: 'none' }, { file: `${WORD}s/logo.png` }]
    expect(findWindowsWordForDirectory(files)).toEqual([`src/get${CAPITALIZED}.ts`, `${WORD}s/logo.png`])
  })

  it('should leave out the text of a file of the exempt tag', () => {
    const files = [
      { file: 'libs/run/CHANGELOG.md', text: `the ${WORD}` },
      { file: '.changeset/renamed.md', text: `the ${WORD}` },
    ]
    expect(findWindowsWordForDirectory(files)).toEqual([])
  })

  it('should name a file of the exempt tag that holds the word in its path, as a waiting changeset', () => {
    const file = `.changeset/${WORD}-renamed.md`
    expect(findWindowsWordForDirectory([{ file, text: `the ${WORD}` }])).toEqual([file])
  })

  it('should pass the word alone in a code span of a Markdown file', () => {
    const mention = `never \`${WORD}\``
    const files = [
      { file: 'a.md', text: `${mention}\n${mention}, a ${WORD}\n\`${WORD} path\`` },
      { file: 'a.ts', text: mention },
    ]
    expect(findWindowsWordForDirectory(files)).toEqual(['a.md:2', 'a.md:3', 'a.ts:1'])
  })

  it('should pair the backticks of a line from its start', () => {
    const lines = [
      `\`a\`${WORD}\`b\``,
      `a \` and \`${WORD}\``,
      `\\\`${WORD}\\\``,
      `\`\` \`${WORD}\` \`\``,
      `\`a\`\`${WORD}\``,
    ]
    const files = [{ file: 'a.md', text: lines.join('\n') }]
    expect(findWindowsWordForDirectory(files)).toEqual(['a.md:1', 'a.md:2', 'a.md:3', 'a.md:4', 'a.md:5'])
  })

  it('should pass a code span of any number of backticks that holds only the word', () => {
    const text = `\`a\` \`${CAPITALIZED}\`, \`\`${WORD}\`\`, \\\\\`${WORD}\``
    expect(findWindowsWordForDirectory([{ file: 'a.md', text }])).toEqual([])
  })

  it('should pass another word that holds the letters', () => {
    const files = [{ file: 'scaffolder.ts', text: 'a Scaffolder' }]
    expect(findWindowsWordForDirectory(files)).toEqual([])
  })

  it('should name nothing for a file without the word', () => {
    const files = [{ file: 'a.ts', text: 'a directory' }, { file: 'logo.png' }]
    expect(findWindowsWordForDirectory(files)).toEqual([])
  })
})
