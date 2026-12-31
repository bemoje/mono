import { describe } from 'vitest'
import { it } from 'vitest'
import { renderReadmes } from '../../../src/lib/readme/renderReadmes'

describe(renderReadmes.name, () => {
  it.todo('should render the root readme with each part between its tags made new, the table of contents last')
  it.todo('should render the readme of each lib that exports something with the list of its exports, and no other')
  it.todo('should write no file')
})
