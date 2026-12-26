import { describe } from 'vitest'
import { it } from 'vitest'

describe('pdfSplitPages', () => {
  it.todo('should write a file for each page, with the text of that page')
  it.todo('should give the paths in the order of the pages')
  it.todo('should name the files from 1, with zeros in front to the length of the last number')
  it.todo('should make the output folder, also a nested one')
  it.todo('should replace files of the same name and keep the others')
  it.todo('should keep the form fields of a page and its links to the web')
  it.todo('should hold nothing of the pages that a page links to')
  it.todo('should hold nothing of the form fields of other pages that share a parent field')
  it.todo('should write files with the password of the file, when it has one')
  it.todo('should split a file that has only an owner password without one')
  it.todo('should make no folder and write nothing for a file that is missing')
  it.todo('should make no folder and write nothing for a file that is no PDF, empty or cut off')
  it.todo('should split a file that is cut off after its last page')
  it.todo(
    'should reject for a page that cannot be copied, with its number, and keep the files of the pages before it'
  )
  it.todo('should make no folder and write nothing for a password that is wrong or not given')
})
