import { mdParseTable } from '../mdParseTable'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(mdParseTable.name, () => {
  it.todo('should pass the examples')

  describe('table', () => {
    it.todo('should give an empty array for an empty text, one of spaces and one of empty lines')
    it.todo('should give the rows, the header first')
    it.todo('should trim each line and each cell')
    it.todo('should keep empty cells')
    it.todo('should read more than two rows and columns')
    it.todo('should leave out empty lines, also between rows')
    it.todo('should read \\r\\n and \\r as line endings')
    it.todo('should read a table without outer pipes')
    it.todo('should read a table with a header only')
    it.todo('should give a row as many cells as the header, filled with empty ones or cut off')
    it.todo('should keep a body row of dashes, also as the first row below the separator')
  })

  describe('separator row', () => {
    it.todo('should leave out a separator row with alignment')
    it.todo('should throw when the second row is no separator, and for a header alone')
    it.todo('should throw when the separator row has not as many cells as the header')
    it.todo('should throw for dashes alone below a header, which GitHub reads as a heading')
    it.todo('should read a one column table with a separator of :--- and no pipe')
  })

  describe('escaped pipe', () => {
    it.todo('should read an escaped pipe as a pipe in the cell')
    it.todo('should read an escaped pipe at the end and at the start of a cell, with and without outer pipes')
    it.todo('should take one backslash of two before a pipe, and not split')
    it.todo('should keep a backslash that no pipe follows')
  })

  describe('round trip with arrTableToMarkdown', () => {
    it.todo('should give back a table, also one with a column of empty cells and a header only')
    it.todo('should give back cells with pipes, also with a backslash before the pipe or at the end of the cell')
    it.todo('should give back a line break of a cell as <br>')
  })
})
