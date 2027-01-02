import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { resolveIncludes } from '../../../src/actions/buildIndex/resolveIncludes'
import { testSettings } from '../../helpers/testSettings'

describe(resolveIncludes.name, () => {
  const root = makeTempDir('includes', {
    'home/a.ts': '',
    'home/work/b.ts': '',
    'home/dist/app/c.ts': '',
    'data/d.ts': '',
  })
  const [home, data] = [`${root}/home`, `${root}/data`]
  afterAll(() => {
    return removeWhenFree(root)
  })

  const resolve = (include: string[], ignore: string[] = []) => {
    const settings = testSettings({ include, ignore })
    return resolveIncludes({
      settings,
      log: () => {},
      filter: {
        dir: () => {
          return true
        },
        file: () => {
          return true
        },
      },
      fspaths: [],
    })
  }

  it('should give what each include names, each alternative of a bar by itself, each directory once', () => {
    expect(resolve([`${home}|${data}`, data])).toEqual([data, home])
    expect(resolve([`${root}/nosuch|${data}`])).toEqual([data])
  })

  it('should leave a directory inside another to the walk of that one', () => {
    expect(resolve([home, `${home}/work`])).toEqual([home])
    expect(resolve([`${home}/work`, root])).toEqual([root])
  })

  it('should walk a directory by itself where an ignored one is between it and the one around it', () => {
    expect(resolve([home, `${home}/work`], [home])).toEqual([home, `${home}/work`])
    expect(resolve([home, `${home}/dist/app`], ['dist/'])).toEqual([home, `${home}/dist/app`])
    expect(resolve([home, `${home}/dist/app`], ['dist/', `!${home}/dist`])).toEqual([home])
  })
})
