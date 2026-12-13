import { describe } from 'vitest'
import { it } from 'vitest'

describe('lawFormState', () => {
  it.todo('paneForm > should show the form that was opened, else the proposal the address names, filled from it')
  it.todo('paneForm > should show the form of a proposal already answered yes, which is where its link leads')
  it.todo('paneForm > should show nothing outside Laws')
  it.todo('closeLawForm > should keep the draft, and give the pane back to the law form a situation came from')
  it.todo("closeLawForm > should leave a proposal's form by selecting another row")
  it.todo('sendLawWrite > should drop the draft once the server wrote it, and keep it when it refused')
  it.todo('sendLawWrite > should keep the refusal of a form until it is dismissed, however the data changes')
})
