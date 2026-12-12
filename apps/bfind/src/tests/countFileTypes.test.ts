import { countFileTypes } from '../actions/buildIndex/countFileTypes'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { testConfig } from './helpers/testConfig'

const FSPATHS = ['/a/x.ts', '/b/x.ts', '/a/y.TS', '/a/Makefile', '/a/README.md', '/a/readme', '/a/noext']

/** The types that have files. */
const counted = (counts: Record<string, number>) => {
  return Object.fromEntries(
    Object.entries(counts).filter(([, n]) => {
      return n > 0
    })
  )
}

describe(countFileTypes.name, () => {
  it('should count a file for every type it is of, and files of the same name each', () => {
    expect(counted(countFileTypes(testConfig(), FSPATHS))).toEqual({
      make: 1,
      markdown: 1,
      md: 1,
      readme: 2,
      ts: 3,
      typescript: 3,
      typoscript: 3,
    })
  })

  it('should match the names by case when the config does not ignore it', () => {
    const counts = countFileTypes(testConfig({ caseInsensitive: false }), FSPATHS)
    expect(counted(counts)).toMatchObject({ readme: 1, ts: 2 })
  })

  it('should count the types of the config, and have 0 for a type without files', () => {
    const counts = countFileTypes(
      testConfig({ types: { mine: ['*.md', 'Makefile'], empty: ['*.nothing'] } }),
      FSPATHS
    )
    expect(counts.mine).toBe(2)
    expect(counts.empty).toBe(0)
    expect(counts.rust).toBe(0)
  })

  it('should have 0 for every type without files', () => {
    expect(counted(countFileTypes(testConfig(), []))).toEqual({})
  })
})
