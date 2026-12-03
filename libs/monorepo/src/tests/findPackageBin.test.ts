import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findPackageBin } from '../findPackageBin'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'find-package-bin-')))
const install = (name: string, bin: unknown) =>
  fs.outputJsonSync(upath.join(root, 'node_modules', name, 'package.json'), { name, bin })
install('one', './bin/one.js')
install('@scope/two', { 'two': 'cli/two.mjs', 'two-other': './cli/other.mjs' })
install('typescript', { tsc: './bin/tsc' })
install('none', undefined)
const nested = upath.join(root, 'libs', 'x')
fs.ensureDirSync(nested)

describe(findPackageBin.name, () => {
  afterAll(() => fs.removeSync(root))

  it('should find the bin file of a package, named in its package.json as a string or by name', () => {
    expect(findPackageBin('one', undefined, root)).toBe(upath.join(root, 'node_modules/one/bin/one.js'))
    expect(findPackageBin('@scope/two', undefined, root)).toBe(
      upath.join(root, 'node_modules/@scope/two/cli/two.mjs')
    )
    expect(findPackageBin('@scope/two', 'two-other', root)).toBe(
      upath.join(root, 'node_modules/@scope/two/cli/other.mjs')
    )
    expect(findPackageBin('typescript', 'tsc', root)).toBe(upath.join(root, 'node_modules/typescript/bin/tsc'))
  })

  it('should look in the node_modules of the given directory and of every directory above it', () => {
    expect(findPackageBin('one', 'one', nested)).toBe(upath.join(root, 'node_modules/one/bin/one.js'))
  })

  it('should look from the current working directory by default', () => {
    const cwd = process.cwd()
    process.chdir(nested)
    try {
      expect(findPackageBin('one')).toBe(upath.join(root, 'node_modules/one/bin/one.js'))
    } finally {
      process.chdir(cwd)
    }
  })

  it('should throw when the package has no such bin', () => {
    expect(() => findPackageBin('one', 'other', root)).toThrow('The package one has no bin named other.')
    expect(() => findPackageBin('@scope/two', 'three', root)).toThrow(
      'The package @scope/two has no bin named three.'
    )
    expect(() => findPackageBin('none', undefined, root)).toThrow('The package none has no bin named none.')
  })

  it('should throw when the package is not installed', () => {
    expect(() => findPackageBin('not-installed', undefined, nested)).toThrow(
      `The package not-installed is not installed in ${nested} or a directory above it.`
    )
  })
})
