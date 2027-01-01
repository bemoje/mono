import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { subpathsOfIndexExports } from '../../src/internal/subpathsOfIndexExports'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'subpaths-of-index-exports-')))
afterAll(() => {
  return removeWhenFree(dir)
})

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
  fs.writeFileSync(path.join(dir, file), content)
}

// A file written twice in the same moment may keep its mtime: a time of its own makes the change seen
let time = Date.now() / 1000
const touch = (file: string) => {
  time += 10
  fs.utimesSync(path.join(dir, file), time, time)
}

describe(subpathsOfIndexExports.name, () => {
  it('keeps what it found until a file that it read changes or is gone', () => {
    write('package.json', JSON.stringify({ exports: { '.': './index.ts', './a': './a.ts', './b': './b.ts' } }))
    write('index.ts', `export * from './a'\n`)
    write('a.ts', `export const a = 1\n`)
    write('b.ts', `export const b = 1\n`)

    const first = subpathsOfIndexExports(dir)
    expect([...first]).toEqual([['a', 'a']])
    expect(subpathsOfIndexExports(dir)).toBe(first)

    write('index.ts', `export * from './a'\nexport * from './b'\n`)
    touch('index.ts')
    expect([...subpathsOfIndexExports(dir)]).toEqual([
      ['a', 'a'],
      ['b', 'b'],
    ])

    fs.rmSync(path.join(dir, 'a.ts'))
    expect([...subpathsOfIndexExports(dir)]).toEqual([['b', 'b']])
  })

  it('sees a file that appears where a re-export looked for one and found nothing', () => {
    write('package.json', JSON.stringify({ exports: { '.': './index.ts', './c': './c.ts' } }))
    touch('package.json')
    write('index.ts', `export * from './c'\n`)
    touch('index.ts')
    expect([...subpathsOfIndexExports(dir)]).toEqual([])

    write('c.ts', `export const c = 1\n`)
    expect([...subpathsOfIndexExports(dir)]).toEqual([['c', 'c']])
  })

  it('finds nothing in a directory without package.json', () => {
    fs.mkdirSync(path.join(dir, 'bare'))
    expect([...subpathsOfIndexExports(path.join(dir, 'bare'))]).toEqual([])
  })

  it('lets through a failure to read package.json other than its absence or not being JSON', () => {
    fs.mkdirSync(path.join(dir, 'odd/package.json'), { recursive: true })
    expect(() => {
      return subpathsOfIndexExports(path.join(dir, 'odd'))
    }).toThrow(expect.objectContaining({ code: 'EISDIR' }))
  })
})
