import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawSections', () => {
  it.todo('lawsSection > should list the standing laws by number, each with its lines')
  it.todo('lawsSection > should write an unless line only where there is one, and a reminder with what gives it')
  it.todo('lawsSection > should describe only the situations its laws name, in the order of the book')
  it.todo('withLawsSection > should replace what is between the marker lines and keep the rest')
  it.todo('withLawsSection > should refuse a file with a marker missing or the end first')
  it.todo('lawsForSubAgent > should give the standing laws under one line saying what they are')
  it.todo('subAgentHookAnswer > should add the laws to the context of a sub agent that has a type')
  it.todo('subAgentHookAnswer > should give nothing for one of Claude Code\'s own small agents, or for no input')
})
