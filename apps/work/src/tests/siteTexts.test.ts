import { describe } from 'vitest'
import { it } from 'vitest'

describe('siteTexts', () => {
  it.todo('paperText > should give a paper as text and as HTML with raw HTML escaped and references made links')
  it.todo('agentTexts > should give the brief and report of an agent by its ID, and nothing for an unknown ID')
  it.todo('agentTexts > should take an ID with SQL in it as a value, never as SQL')
  it.todo('findText > should find the words as plain text, case aside, never as a pattern')
  it.todo('findText > should refuse words shorter than 2 or longer than 200 characters')
  it.todo('findText > should give at most 30 hits, each line cut around the hit, and say there were more')
  it.todo('findText > should read only what readPaper gives, and find in the paths of changed files')
  it.todo('GET /api/paper, /api/agent, /api/find > should be refused without the token')
})
