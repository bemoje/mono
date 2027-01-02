import { PathFilter } from '../../../src/actions/buildIndex/PathFilter'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { resolveIncludes } from '../../../src/actions/buildIndex/resolveIncludes'
import { testSettings } from '../../helpers/testSettings'

describe(resolveIncludes.name, () => {
  const root = makeTempDir('includes', {
    'home/work/b.ts': '',
    'home/out/app/c.ts': '',
    'data/d.ts': '',
  })
  const [home, data] = [`${root}/home`, `${root}/data`]
  afterAll(() => {
    return removeWhenFree(root)
  })

  /** The directories walked, and what was told. */
  const resolve = (include: string[], ignore: string[] = []) => {
    const logged: string[] = []
    const log = (line: string) => {
      return logged.push(line)
    }
    const settings = { ...testSettings({ include, ignore }), printScanIgnored: true }
    const walked = resolveIncludes({ settings, log, filter: new PathFilter(settings, log), fspaths: [] })
    return { walked, logged }
  }

  it('should give what each include names, each alternative of a bar by itself, each directory once', () => {
    expect(resolve([`${home}|${data}`, data, `${root}/nosuch|${data}/`]).walked).toEqual([data, home])
  })

  it('should give a directory inside another too, which is walked by itself', () => {
    expect(resolve([`${home}/work`, home]).walked).toEqual([home, `${home}/work`])
  })

  it.each(['out', 'out/', 'home/out', '{.,}out/', `${home}/out`])(
    'should leave out a directory that the ignore glob %j is of, and tell of it as of anything ignored',
    (ignored) => {
      const out = `${home}/out`
      expect(resolve([out, data], [ignored])).toEqual({
        walked: [data],
        logged: [`Ignored by --ignore ${ignored}: ${out}`],
      })
      expect(resolve([out, data], [ignored, `!${out}`])).toEqual({ walked: [data, out], logged: [] })
    }
  )

  it('should give a directory below an ignored one, that no ignore glob is of itself', () => {
    expect(resolve([home, `${home}/work`], [home]).walked).toEqual([`${home}/work`])
    expect(resolve([home, `${home}/out/app`], ['out/']).walked).toEqual([home, `${home}/out/app`])
  })

  it('should read a group of alternatives as an ignore glob does', () => {
    expect(resolve([`${root}/(home|data)`]).walked).toEqual([data, home])
  })

  it.runIf(isWindows())('should take any case and any slashes for the same directory on Windows', () => {
    const written = data.toUpperCase().replaceAll('/', '\\')
    expect(resolve([written, data]).walked).toEqual([data])
    expect(resolve([data], [written]).walked).toEqual([])
  })
})
