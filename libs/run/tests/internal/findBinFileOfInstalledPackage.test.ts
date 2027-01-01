import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findBinFileOfInstalledPackage } from '../../src/internal/findBinFileOfInstalledPackage'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'find-bin-file-'))
const install = (name: string, bin: unknown) => {
  const directory = path.join(root, 'node_modules', name)
  fs.mkdirSync(directory, { recursive: true })
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name, bin }))
}
install('one', './bin/one.js')
install('@scope/two', { 'two': 'cli/two.mjs', 'two-other': './cli/other.mjs' })
install('none', undefined)
const nested = path.join(root, 'libs', 'x')
fs.mkdirSync(nested, { recursive: true })

describe(findBinFileOfInstalledPackage.name, () => {
  afterAll(() => {
    return removeWhenFree(root)
  })

  it('should find the bin file, named in the package.json as a string or by name, from a directory up', () => {
    expect(findBinFileOfInstalledPackage('one', 'one', nested)).toBe(
      path.join(root, 'node_modules/one/bin/one.js')
    )
    expect(findBinFileOfInstalledPackage('@scope/two', 'two', root)).toBe(
      path.join(root, 'node_modules/@scope/two/cli/two.mjs')
    )
    expect(findBinFileOfInstalledPackage('@scope/two', 'two-other', root)).toBe(
      path.join(root, 'node_modules/@scope/two/cli/other.mjs')
    )
  })

  it('should throw when the package has no such bin', () => {
    expect(() => {
      return findBinFileOfInstalledPackage('one', 'other', root)
    }).toThrow('The package one has no bin named other.')
    expect(() => {
      return findBinFileOfInstalledPackage('@scope/two', 'three', root)
    }).toThrow('has no bin named three.')
    expect(() => {
      return findBinFileOfInstalledPackage('none', 'none', root)
    }).toThrow('has no bin named none.')
  })

  it('should throw when the package is not installed', () => {
    expect(() => {
      return findBinFileOfInstalledPackage('not-installed', 'x', nested)
    }).toThrow(`The package not-installed is not installed in ${nested} or a directory above it.`)
  })
})
