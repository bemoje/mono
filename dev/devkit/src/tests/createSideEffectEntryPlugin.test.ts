import { createSideEffectEntryPlugin } from '../repo/exports/createSideEffectEntryPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import upath from 'upath'

const SRC = upath.resolve('/lib/src')

type OnResolve = (args: { path: string; importer: string; resolveDir: string }) => unknown

/** The callback that the plugin gives esbuild, for a build of the given entries. */
function onResolveOf(entryPoints: unknown): OnResolve {
  let callback: OnResolve | undefined
  const build = {
    initialOptions: { entryPoints },
    onResolve: (_options: unknown, fn: OnResolve) => {
      callback = fn
    },
  }
  void createSideEffectEntryPlugin(SRC).setup(build as never)
  return callback!
}

const resolve = (onResolve: OnResolve, path: string, importer = `${SRC}/internal/enable.ts`) => {
  return onResolve({ path, importer, resolveDir: importer.slice(0, importer.lastIndexOf('/')) })
}

describe(createSideEffectEntryPlugin.name, () => {
  const onResolve = onResolveOf({ index: `${SRC}/index.ts`, enable: `${SRC}/internal/enable.ts` })

  it('should take an export of the lib from the built index in a side-effect entry', () => {
    expect(resolve(onResolve, '../enablePrettyStackTrace')).toEqual({ path: './index.js', external: true })
    expect(resolve(onResolve, '../types/Options')).toEqual({ path: './index.js', external: true })
    expect(resolve(onResolve, '../index')).toEqual({ path: './index.js', external: true })
  })

  it('should fail for an internal file of the lib in a side-effect entry', () => {
    expect(resolve(onResolve, './helper')).toMatchObject({
      errors: [{ text: expect.stringContaining('./helper') }],
    })
  })

  it('should leave the index, the files it imports and what is outside src to esbuild', () => {
    expect(resolve(onResolve, './enablePrettyStackTrace', `${SRC}/index.ts`)).toBeUndefined()
    expect(resolve(onResolve, '../enablePrettyStackTrace', `${SRC}/internal/helper.ts`)).toBeUndefined()
    expect(resolve(onResolve, '../../package.json')).toBeUndefined()
  })

  it('should take the entries as a list too', () => {
    const fromList = onResolveOf([`${SRC}/index.ts`, { in: `${SRC}/internal/enable.ts` }])
    expect(resolve(fromList, '../enablePrettyStackTrace')).toEqual({ path: './index.js', external: true })
  })
})
