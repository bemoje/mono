import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { userConfigFile } from '../src/userConfigFile'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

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
  await removeWhenFree(APP_PATH)
})

describe('userConfigFile', () => {
  it('should save the resume in the home directory by default', () => {
    expect(userConfigFile.load().outpath).toBe('/home/me/resume.pdf')
  })

  it('should write its file with the schema first and beside it, and keep one of before byte for byte', () => {
    const text = `{
  "$schema": "./config.schema.json",
  "username": "",
  "outpath": "/home/me/resume.pdf",
  "social": [],
  "ignore": {
    "work": [],
    "education": [],
    "projects": [],
    "skills": [],
    "languages": [],
    "recommendations": []
  }
}
`
    userConfigFile.reset()
    expect(fs.readFileSync(`${APP_PATH}/config.json`, 'utf8')).toBe(text)
    expect(fs.existsSync(`${APP_PATH}/config.schema.json`)).toBe(true)
    userConfigFile.load()
    expect(fs.readFileSync(`${APP_PATH}/config.json`, 'utf8')).toBe(text)
  })
})
