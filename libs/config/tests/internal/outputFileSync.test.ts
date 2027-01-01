import { afterAll } from 'vitest'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { outputFileSync } from '../../src/internal/outputFileSync'
import { randomUUID } from 'node:crypto'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const testDir = getTempDataPath('config-tests', randomUUID())

describe(outputFileSync.name, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('examples', () => {
    expect(() => {
      const filepath = upath.join(testDir, 'a', 'b', 'config.json')
      outputFileSync(filepath, 'one')
      outputFileSync(filepath, 'two')
      assert.strictEqual(fs.readFileSync(filepath, 'utf8'), 'two', 'written')
    }).not.toThrow()
  })

  it.runIf(process.platform === 'win32')('should say that a directory has a name Windows refuses', () => {
    expect(() => {
      outputFileSync(upath.join(testDir, 'a|b', 'config.json'), '')
    }).toThrow(expect.objectContaining({ code: 'EINVAL', message: expect.stringContaining('invalid characters') }))
  })
})
