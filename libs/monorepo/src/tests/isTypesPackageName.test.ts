import { describe } from 'vitest'
import { expect } from 'vitest'
import { getTypesPackageName } from '../getTypesPackageName'
import { isTypesPackageName } from '../isTypesPackageName'
import { it } from 'vitest'

describe(isTypesPackageName.name, () => {
  it('should tell a package of DefinitelyTyped, as getTypesPackageName names them, from any other', () => {
    expect(isTypesPackageName(getTypesPackageName('fs-extra'))).toBe(true)
    expect(isTypesPackageName(getTypesPackageName('@scope/name'))).toBe(true)
    expect(isTypesPackageName('fs-extra')).toBe(false)
    expect(isTypesPackageName('type-fest')).toBe(false)
    expect(isTypesPackageName('@typescript-eslint/utils')).toBe(false)
  })
})
