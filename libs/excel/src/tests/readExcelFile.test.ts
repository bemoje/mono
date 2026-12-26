import { describe } from 'vitest'
import { it } from 'vitest'
import { readExcelFile } from '../readExcelFile'

describe(readExcelFile.name, () => {
  it.todo('should read every worksheet by its name, in the order of the file')
  it.todo('should put worksheets named by whole numbers first')
  it.todo('should read a worksheet named __proto__ or constructor as a property of its own')
  it.todo('should read text, numbers, booleans and dates as their types')
  it.todo('should read a formula as its result')
  it.todo('should read a formula without a result and a formula that gives an empty text as null')
  it.todo('should read a link as its text')
  it.todo('should read rich text as its text, also where a part of it is a space')
  it.todo('should read an error as null')
  it.todo('should trim text, and read text of only spaces as null')
  it.todo('should read a line break that Excel wrote as CRLF as LF')
  it.todo('should read a carriage return that Excel wrote as _x000D_')
  it.todo('should keep empty rows before and between rows with values, and leave out those at the end')
  it.todo('should read an empty cell as null, with every row as long as the widest')
  it.todo('should read a worksheet without values as no rows')
  it.todo('should leave out a chart sheet')
  it.todo('should reject for a file that is missing')
  it.todo('should reject for a file that is not an .xlsx')
  it.todo('should reject for an .xlsx that is cut off')
})
