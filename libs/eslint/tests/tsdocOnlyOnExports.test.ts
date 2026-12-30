import { describe } from 'vitest'
import { it } from 'vitest'
import { tsdocOnlyOnExports } from '../src/tsdocOnlyOnExports'

describe('tsdoc-only-on-exports', () => {
  it.todo(
    'should refuse a block comment on a declaration that is not exported, inside a body, on an import, on a re-export and on nothing'
  )
  it.todo('should refuse a block comment that is no TSDoc, on an export too')
  it.todo('should refuse a TSDoc after the code of its line, and one that a blank line parts from the export')
  it.todo('should refuse the first of two block comments above an export')
  it.todo('should refuse a TSDoc on a private member and on what is inside a private one')
  it.todo(
    'should let a TSDoc stand on an exported declaration, also a default, a decorated, an overloaded and a later exported one'
  )
  it.todo(
    'should let a TSDoc stand on a member, a property at any depth, a parameter, a type parameter, an enum member, a member of a union and a named one of a tuple'
  )
  it.todo('should let a TSDoc stand above a directive that is above the export')
  it.todo(
    'should let a TSDoc stand on what the compiler macros of a component take, written in place, named, joined and extended'
  )
  it.todo('should refuse a TSDoc on the call of a macro, on the type it takes and on the members of another type')
  it.todo('should not take a macro for one outside a component')
  it.todo('should be turned off for a comment of several lines by a directive above it')
})
