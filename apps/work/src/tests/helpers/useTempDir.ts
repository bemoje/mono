import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** A temporary folder for each test of the suite that calls it, removed after the test: `dir.path`. */
export function useTempDir(): { readonly path: string } {
  const dir = { path: '' }
  beforeEach(() => {
    dir.path = fs.mkdtempSync(path.join(os.tmpdir(), 'work-'))
  })
  afterEach(() => {
    fs.rmSync(dir.path, { recursive: true, force: true })
  })
  return dir
}
