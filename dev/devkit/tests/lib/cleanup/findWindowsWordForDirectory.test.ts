import { describe } from 'vitest'
import { findWindowsWordForDirectory } from '../../../src/lib/cleanup/findWindowsWordForDirectory'
import { it } from 'vitest'

describe(findWindowsWordForDirectory.name, () => {
  it.todo('should name the file and the line of a use in a text')
  it.todo('should name a file that holds the word in its path')
  it.todo('should leave out a file of the exempt tag, in its path and its text')
  it.todo('should pass the word alone in a code span of a Markdown file')
  it.todo('should pass another word that holds the letters')
  it.todo('should name nothing for a file without the word')
})
