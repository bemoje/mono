import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/** A temp directory for the files of a test file, removed after its tests. */
export function useTempDir(): { dirpath: string; writePdf: (bytes: Buffer | string) => string } {
  const dirpath = fs.mkdtempSync(path.join(os.tmpdir(), 'bemoje-pdf-'))
  let fileCount = 0
  afterAll(() => {
    return removeWhenFree(dirpath)
  })

  return {
    dirpath,
    writePdf(bytes: Buffer | string): string {
      const filepath = path.join(dirpath, `${++fileCount}.pdf`)
      fs.writeFileSync(filepath, bytes)
      return filepath
    },
  }
}
