import { describe } from 'vitest'
import { it } from 'vitest'
import { writeExcelFile } from '../writeExcelFile'

describe(writeExcelFile.name, () => {
  it.todo('should write text, numbers, booleans and null that read back the same')
  it.todo('should write a date, to the millisecond, that reads back as the same Date')
  it.todo('should write a date with a format that shows date and time')
  it.todo('should make each column with a date wide enough to show it')
  it.todo('should write text that looks like a formula or a number as text')
  it.todo('should write several worksheets in the order of the keys')
  it.todo('should write empty rows, empty cells and a worksheet without rows')
  it.todo('should write a worksheet named __proto__ or constructor')
  it.todo('should replace an existing file')
  it.todo('should make missing folders')
  it.todo('should throw for no worksheets, and write nothing')
  it.todo('should throw for an empty worksheet name')
  it.todo('should throw for a worksheet name with a control character')
  it.todo('should throw for a worksheet name that Excel refuses, and write nothing')
  it.todo('should throw for two worksheet names that differ only in case')
  it.todo('should throw for a number that is not finite')
  it.todo('should throw for an invalid Date')
  it.todo('should take a text of 32767 characters, and throw for one more')
  it.todo('should take 16384 columns, and throw for one more')
  it.todo('should throw for more than 1048576 rows')
  it.todo('should keep the existing file and leave no partial file when the write fails')
  it.todo('should leave no partial file when the file cannot be put in place')
})
