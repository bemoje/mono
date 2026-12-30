import { describe } from 'vitest'
import { it } from 'vitest'
import { noTemplateDisable } from '../src/noTemplateDisable'

describe('no-template-disable', () => {
  it.todo(
    'should refuse a disable in the markup of a component, with and without the names of rules, and one outside every element'
  )
  it.todo('should refuse the other directives, and one for the next line that names no rule')
  it.todo('should let one for the next line that names its rules stand')
  it.todo(
    'should refuse a directive that names this rule, and report what it was to hide with the processor of the Vue plugin on'
  )
  it.todo('should do nothing in a file that is no component')
})
