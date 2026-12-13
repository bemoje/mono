import { describe } from 'vitest'
import { it } from 'vitest'

describe('workData', () => {
  it.todo('refresh > should fetch one at a time and queue one more, so a burst of changes costs two fetches')
  it.todo(
    'refresh > should keep the last facts when a fetch fails, and mark the console not live from the first failure'
  )
  it.todo('refresh > should show Live again when the server answers after it was gone')
  it.todo('refresh > should load nothing more once the server refused the token')
  it.todo('needsYou > should count questions, proposals, doubts and breaches and not what is put off')
})

describe('pieceState', () => {
  it.todo('pieceState > should be run while an agent that has not reported showed a sign of life within quietMs')
  it.todo('pieceState > should be quiet when every agent that has not reported is past quietMs')
  it.todo('pieceState > should be idle when no agent is at work')
})

describe('next.html', () => {
  it.todo('next.html > should be served with the token and the nonce as index.html is, beside it')
  it.todo('ConsoleStatusBar > should say Live with the made time, and Not live with since when and Reload')
  it.todo('ConsoleTopBar > should show the repository name, the Inbox count, the doubt dot and the open pieces')
})
