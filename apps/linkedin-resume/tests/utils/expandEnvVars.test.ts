import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expandEnvVars } from '../../src/utils/expandEnvVars'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('node:os', () => {
  return {
    homedir: () => {
      return '/home/me'
    },
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe(expandEnvVars.name, () => {
  it('should put in the value of a variable, written either way', () => {
    vi.stubEnv('RESUME_DIR', '/cv')
    expect(expandEnvVars('$RESUME_DIR/a/${RESUME_DIR}.pdf')).toBe('/cv/a//cv.pdf')
  })

  it('should put nothing for a variable that is not set', () => {
    vi.stubEnv('RESUME_DIR', undefined)
    expect(expandEnvVars('$RESUME_DIR/resume.pdf')).toBe('/resume.pdf')
  })

  // The default of earlier versions, which a saved config still holds, on a platform without the variable
  it('should read USERPROFILE as the home directory where it is not set', () => {
    vi.stubEnv('USERPROFILE', undefined)
    expect(expandEnvVars('$USERPROFILE/Desktop/resume.pdf')).toBe('/home/me/Desktop/resume.pdf')
  })
})
