import { readChangesets } from '../readChangesets'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(readChangesets.name, () => {
  it.todo('should read the quoted package names of a changeset header')
  it.todo('should read the bump kind of each package')
  it.todo('should skip the README of the changesets folder')
  it.todo('should give the commit that added each changeset file')
})
