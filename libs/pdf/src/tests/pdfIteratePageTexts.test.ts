import { describe } from 'vitest'
import { it } from 'vitest'

describe('pdfIteratePageTexts', () => {
  it.todo('should yield the text of each page, in order')
  it.todo('should yield an empty string for a page with no text')
  it.todo('should yield an empty string for a page with no text in a file with a password')
  it.todo('should yield an empty string for an empty content that is packed, cut off or has a wrong checksum')
  it.todo('should yield an empty string for a content damaged in its first bytes, as for an empty one')
  it.todo(
    'should throw for a page whose compressed content is damaged, with the cause, and after the pages before it'
  )
  it.todo('should throw for a page whose content has an encoding that does not exist')
  it.todo('should check each part of a content in several streams')
  it.todo(
    'should throw, with its name, for a character map that only pdfjs-dist has, also beside text that can be read'
  )
  it.todo('should read the text of a font that is not in the file')
  it.todo('should yield the letters outside ASCII')
  it.todo('should yield the pages from begin to end, counted from 1, both included')
  it.todo('should yield from begin to the last page without an end')
  it.todo('should yield from the first page to end without a begin')
  it.todo('should throw a RangeError for a begin or end that is below 1, past the last page or no whole number')
  it.todo('should throw a RangeError for a begin after the end')
  it.todo('should read a page only when it is asked for')
  it.todo('should close the file when the loop stops early, and after the last page')
  it.todo('should reject for a file that is missing')
  it.todo('should reject for a file that is no PDF, empty or cut off')
  it.todo('should reject for a password that is not given')
  it.todo('should reject for a password that is wrong')
  it.todo('should read a file with a password when it is given')
  it.todo('should read a file with a password when its owner password is given')
  it.todo('should read a file that has only an owner password without one')
  it.todo('should print nothing to the console for a file that pdf.js warns about')
})
