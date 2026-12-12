// @reads libs/monorepo/src/**/*.ts **/package.json

import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaceExports } from '../getWorkspaceExports'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import upath from 'upath'

// A lib whose index exports one of every kind, by every way of exporting
const KINDS: Record<string, string> = {
  'index.ts': [
    "export * from './values'",
    "export * from './types'",
    "export * as grouped from './values'",
    "export { hidden as renamed } from './more'",
    "export { ext } from 'ext-one'",
    "export { missing } from './does-not-exist'",
    "export { default } from './more'",
    '',
  ].join('\n'),
  'values.ts': [
    'export function plain() {}',
    'export async function later() {}',
    'export class Thing {}',
    'export enum Color {',
    "  red = 'red',",
    '}',
    'export const constant = 1',
    'export namespace Space {',
    '  export const inside = 1',
    '}',
    '',
  ].join('\n'),
  'types.ts': [
    'export interface Shape {',
    '  sides: number',
    '}',
    'export type Alias = string | number',
    '// A value and a type of the same name: it is there when the code runs',
    'export const Both = 1',
    'export type Both = number',
    '',
  ].join('\n'),
  'more.ts': [
    'export const hidden = 1',
    'export const notReExported = 2',
    'export default function main() {}',
    '',
  ].join('\n'),
}

// TypeScript reads the files of a whole program for each call, which takes seconds when every test file runs at once
const SLOW = 60_000

describe(getWorkspaceExports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  // The exports of the lib that has one of every kind
  let kinds: ReturnType<typeof getWorkspaceExports>
  const exportsOf = (name: string) => {
    return getWorkspaceExports(
      getWorkspaces(fixture.root).filter((ws) => {
        return ws.name === name
      }),
      fixture.root
    )
  }

  beforeAll(() => {
    fixture = createFixtureRepo()
    fs.outputJsonSync(upath.join(fixture.root, 'libs/kinds/package.json'), { name: '@fix/kinds' })
    for (const [name, code] of Object.entries(KINDS)) {
      fs.outputFileSync(upath.join(fixture.root, 'libs/kinds/src', name), code)
    }
    fs.outputJsonSync(upath.join(fixture.root, 'libs/no-index/package.json'), { name: '@fix/no-index' })
    // The index of a new lib: an empty file
    fs.outputJsonSync(upath.join(fixture.root, 'libs/empty/package.json'), { name: '@fix/empty' })
    fs.outputFileSync(upath.join(fixture.root, 'libs/empty/src/index.ts'), '')
    kinds = exportsOf('@fix/kinds')
  }, SLOW)
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should list every name the index exports, through each export statement, sorted', () => {
    expect(
      kinds.map((exported) => {
        return exported.name
      })
    ).toEqual([
      'Alias',
      'Both',
      'Color',
      'Shape',
      'Space',
      'Thing',
      'constant',
      'default',
      'ext',
      'grouped',
      'later',
      'plain',
      'renamed',
    ])
  })

  it('should tell what kind of thing each export is', () => {
    const kindByName = Object.fromEntries(
      kinds.map((exported) => {
        return [exported.name, exported.kind]
      })
    )
    expect(kindByName).toEqual({
      Alias: 'type',
      Both: 'variable',
      Color: 'enum',
      Shape: 'interface',
      Space: 'namespace',
      Thing: 'class',
      constant: 'variable',
      default: 'function',
      ext: 'variable',
      grouped: 'namespace',
      later: 'function',
      plain: 'function',
      renamed: 'variable',
    })
  })

  it('should tell which exports are only types: not there when the code runs', () => {
    const typesOnly = kinds
      .filter((exported) => {
        return exported.isTypeOnly
      })
      .map((exported) => {
        return exported.name
      })
    expect(typesOnly).toEqual(['Alias', 'Shape'])
  })

  it('should give the file that declares each export, also one that the index exports under another name', () => {
    const files = Object.fromEntries(
      kinds.map((exported) => {
        return [exported.name, exported.filepath]
      })
    )
    const src = upath.join(fixture.root, 'libs/kinds/src')
    expect(files.plain).toBe(upath.join(src, 'values.ts'))
    expect(files.Shape).toBe(upath.join(src, 'types.ts'))
    expect(files.renamed).toBe(upath.join(src, 'more.ts'))
    expect(files.grouped).toBe(upath.join(src, 'values.ts'))
    expect(files.ext).toBe(upath.join(fixture.root, 'node_modules/ext-one/index.d.ts'))
  })

  it('should leave out what is not exported by the index, and an export of a file that is not there', () => {
    const names = kinds.map((exported) => {
      return exported.name
    })
    expect(names).not.toContain('notReExported')
    expect(names).not.toContain('hidden')
    expect(names).not.toContain('missing')
  })

  it(
    'should list the exports of several workspaces, each with its workspace, in the order given',
    () => {
      const workspaces = getWorkspaces(fixture.root).filter((ws) => {
        return ['@fix/b', '@fix/a'].includes(ws.name)
      })
      const exported = getWorkspaceExports(workspaces.toReversed(), fixture.root)
      expect(
        exported.map(({ workspace, name, isTypeOnly }) => {
          return `${workspace.name}: ${name}${isTypeOnly ? ' (type)' : ''}`
        })
      ).toEqual(['@fix/b: B (type)', '@fix/b: bee', '@fix/a: one', '@fix/a: two'])
    },
    SLOW
  )

  it(
    'should list nothing for a workspace without a src/index.ts, or with one that exports nothing',
    () => {
      expect(exportsOf('@fix/no-index')).toEqual([])
      expect(exportsOf('app')).toEqual([])
      expect(exportsOf('@fix/empty')).toEqual([])
    },
    SLOW
  )

  it(
    'should read without the tsconfig.json of the repo root when there is none',
    () => {
      const bare = createFixtureRepo()
      try {
        fs.removeSync(upath.join(bare.root, 'tsconfig.json'))
        const b = getWorkspaces(bare.root).filter((ws) => {
          return ws.name === '@fix/b'
        })
        expect(
          getWorkspaceExports(b, bare.root).map((exported) => {
            return exported.name
          })
        ).toEqual(['B', 'bee'])
      } finally {
        bare.cleanup()
      }
    },
    SLOW
  )

  it(
    'should read without the tsconfig.json of the repo root when it cannot be read',
    () => {
      const bare = createFixtureRepo()
      try {
        // A folder of that name is there, but there is no file to read
        fs.removeSync(upath.join(bare.root, 'tsconfig.json'))
        fs.mkdirSync(upath.join(bare.root, 'tsconfig.json'))
        const b = getWorkspaces(bare.root).filter((ws) => {
          return ws.name === '@fix/b'
        })
        expect(
          getWorkspaceExports(b, bare.root).map((exported) => {
            return exported.name
          })
        ).toEqual(['B', 'bee'])
      } finally {
        bare.cleanup()
      }
    },
    SLOW
  )

  it(
    'should default to the repo that contains the current working directory',
    () => {
      const monorepo = getWorkspaces().filter((ws) => {
        return ws.name === '@bemoje/monorepo'
      })
      expect(
        getWorkspaceExports(monorepo).map((exported) => {
          return exported.name
        })
      ).toContain('getWorkspaces')
    },
    SLOW
  )
})
