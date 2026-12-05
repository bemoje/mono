import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadTypescript } from './loadTypescript'
import ts from 'typescript'

describe(loadTypescript.name, () => {
  it('should give the typescript package that is installed, the same one at every call', () => {
    expect(loadTypescript().version).toBe(ts.version)
    expect(loadTypescript().createSourceFile).toBeTypeOf('function')
    expect(loadTypescript()).toBe(loadTypescript())
  })
})
