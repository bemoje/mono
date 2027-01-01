import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { exportChains } from '../../src/internal/exportChains'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'export-chains-')))
afterAll(() => {
  return removeWhenFree(root)
})

/** A directory of its own for each test, with the files given, and the chains of the names its index.ts exports. */
let count = 0
function chainsOf(files: Record<string, string>) {
  const dir = path.join(root, String(count++))
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), content)
  }
  const chains = exportChains(path.join(dir, 'index.ts'), (file) => {
    return fs.readFileSync(file, 'utf8')
  })
  return Object.fromEntries(
    [...chains].map(([name, chain]) => {
      return [
        name,
        chain.map((link) => {
          return `${path.relative(dir, link.file).replaceAll('\\', '/')}:${link.name}`
        }),
      ]
    })
  )
}

describe(exportChains.name, () => {
  it('follows a module path written with the extension of the output to the source file: ./x.js to x.ts', () => {
    expect(chainsOf({ 'index.ts': `export * from './x.js'\n`, 'x.ts': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'x.ts:a'],
    })
    expect(chainsOf({ 'index.ts': `export { a } from './x.js'\n`, 'x.ts': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'x.ts:a'],
    })
  })

  it('follows ./x.mjs to x.mts', () => {
    expect(chainsOf({ 'index.ts': `export * from './x.mjs'\n`, 'x.mts': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'x.mts:a'],
    })
  })

  it('follows a module path with no extension, with the extension of the file, and to the index of a directory', () => {
    expect(chainsOf({ 'index.ts': `export * from './x'\n`, 'x.ts': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'x.ts:a'],
    })
    expect(chainsOf({ 'index.ts': `export * from './x.ts'\n`, 'x.ts': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'x.ts:a'],
    })
    expect(chainsOf({ 'index.ts': `export * from './lib'\n`, 'lib/index.ts': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'lib/index.ts:a'],
    })
    expect(chainsOf({ 'index.ts': `export * from './x'\n`, 'x.js': `export const a = 1\n` })).toEqual({
      a: ['index.ts:a', 'x.js:a'],
    })
  })

  it('follows a directory to the file that its package.json names, as TypeScript does', () => {
    expect(
      chainsOf({
        'index.ts': `export * from './lib'\n`,
        'lib/package.json': JSON.stringify({ types: './main.ts' }),
        'lib/main.ts': `export const a = 1\n`,
      })
    ).toEqual({ a: ['index.ts:a', 'lib/main.ts:a'] })
  })

  it('ends the chain at a path that names nothing, at a package name, and at a declaration file', () => {
    expect(chainsOf({ 'index.ts': `export * from './nothing'\nexport { b } from './gone'\n` })).toEqual({
      b: ['index.ts:b'],
    })
    expect(
      chainsOf({ 'index.ts': `export { a } from 'pkg'\n`, 'node_modules/pkg/index.ts': `export const a = 1\n` })
    ).toEqual({
      a: ['index.ts:a'],
    })
    expect(
      chainsOf({ 'index.ts': `export { a } from './x'\n`, 'x.d.ts': `export declare const a: number\n` })
    ).toEqual({
      a: ['index.ts:a'],
    })
  })

  it('takes the names a file declares and passes on what it re-exports, by name over a star and with no default', () => {
    expect(
      chainsOf({
        'index.ts': `export * from './x'\nexport * from './y'\nexport { b as c } from './y'\nexport default 1\n`,
        'x.ts': `export const a = 1, { d } = {}\nexport function f() {}\nexport default 2\n`,
        'y.ts': `export const a = 2\nexport const b = 3\nexport * as ns from './x'\n`,
      })
    ).toEqual({
      default: ['index.ts:default'],
      c: ['index.ts:c', 'y.ts:b'],
      a: ['index.ts:a', 'x.ts:a'],
      f: ['index.ts:f', 'x.ts:f'],
      b: ['index.ts:b', 'y.ts:b'],
      ns: ['index.ts:ns', 'y.ts:ns'],
    })
  })

  it('ends a cycle of re-exports, and gives nothing for a file it cannot parse', () => {
    expect(
      chainsOf({ 'index.ts': `export * from './x'\nexport const a = 1\n`, 'x.ts': `export * from './index'\n` })
    ).toEqual({ a: ['index.ts:a'] })
    expect(chainsOf({ 'index.ts': `export * from './x'\n`, 'x.ts': `export const = \n` })).toEqual({})
  })
})
