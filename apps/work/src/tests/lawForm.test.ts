import { describe } from 'vitest'
import { it } from 'vitest'

describe('lawForm', () => {
  it.todo(
    'makeBody > should send the law, its situations, severity, consequence and keeper, and no number or date'
  )
  it.todo(
    'makeBody > should leave a blank situation out, and a half-filled one in so the server names what is missing'
  )
  it.todo('makeBody > should send no severity until one is chosen, and no through for the reader')
  it.todo('changeBody > should send the number of the law with the law said anew')
  it.todo('repealBody > should send the number and the trimmed reason')
  it.todo('situationBody > should send the name, what it covers and what sees the moment')
  it.todo(
    "fieldsOfLaw > should fill the form from the law as the book has it, with a proposal's words in its place"
  )
  it.todo('readLawFields > should give back a kept draft and nothing for text that is not a law form')
})
