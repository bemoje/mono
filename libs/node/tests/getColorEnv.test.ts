import { afterEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getColorEnv } from '../src/getColorEnv'
import { it } from 'vitest'

describe(getColorEnv.name, () => {
  const colorsEnabled = colors.enabled

  afterEach(() => {
    colors.enabled = colorsEnabled
  })

  it.each([
    [true, { FORCE_COLOR: '1', NO_COLOR: undefined }],
    [false, { FORCE_COLOR: undefined, NO_COLOR: '1' }],
  ])('should, with the colors of this process on: %s, give %j', (isEnabled, env) => {
    colors.enabled = isEnabled
    expect(getColorEnv()).toStrictEqual(env)
  })
})
