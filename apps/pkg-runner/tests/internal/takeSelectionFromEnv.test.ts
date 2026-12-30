import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { createSelectionEnv } from '../../src/internal/createSelectionEnv'
import { SELECTION_VARIABLE } from '../../src/internal/SELECTION_VARIABLE'
import { takeSelectionFromEnv } from '../../src/internal/takeSelectionFromEnv'

describe(takeSelectionFromEnv.name, () => {
  afterEach(() => {
    delete process.env[SELECTION_VARIABLE]
  })

  function handOver(selection: string[]): string[] {
    Object.assign(process.env, createSelectionEnv(selection))
    return takeSelectionFromEnv()
  }

  it.each([
    ['a comma', 'lint,fix'],
    ['quotes and a backslash', `say "hi" 'there' \\o`],
    ['a line break', 'a\nb'],
    ['an equals sign', 'a=b'],
    ['an empty name', ''],
    ['spaces around', ' a '],
    ['non-ASCII', 'byg-æøå-🚀'],
    ['a NUL, which no variable can hold', 'a\0b'],
    ['half of a surrogate pair', 'a\ud800'],
  ])('should keep a name with %s whole', (_, name) => {
    expect(handOver([name, 'dev'])).toEqual([name, 'dev'])
  })

  it('should read nothing selected as nothing, not as one empty name', () => {
    expect(handOver([])).toEqual([])
  })

  it.each(['dev,test', '"dev"', '[1]', '{}', ''])('should read %j as nothing selected', (value) => {
    process.env[SELECTION_VARIABLE] = value
    expect(takeSelectionFromEnv()).toEqual([])
  })

  it('should leave nothing for the scripts that are run next', () => {
    handOver(['dev'])
    expect(process.env).not.toHaveProperty(SELECTION_VARIABLE)
  })
})
