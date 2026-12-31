import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { userConfigFile } from '../src/userConfigFile'
import { vi } from 'vitest'

const APP_PATH = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  return mkdtempSync(`${tmpdir()}/linkedin-resume-`)
})

vi.mock('node:os', async (importOriginal) => {
  return {
    ...(await importOriginal<object>()),
    homedir: () => {
      return '/home/me'
    },
  }
})

vi.mock('../src/constants', () => {
  return { CONFIG_PATH: `${APP_PATH}/config.json` }
})

afterAll(async () => {
  await fs.remove(APP_PATH)
})

describe('userConfigFile', () => {
  it('should save the resume in the home directory by default', () => {
    expect(userConfigFile.load().outpath).toBe('/home/me/resume.pdf')
  })
})
