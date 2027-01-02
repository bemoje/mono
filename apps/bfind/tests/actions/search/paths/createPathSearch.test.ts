import { onTestFinished } from 'vitest'
import { FILE_LIST_FILENAME } from '../../../../src/constants'
import type { SearchOptions } from '../../../../src/actions/search/SearchOptions'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createPathSearch } from '../../../../src/actions/search/paths/createPathSearch'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// Absolute on every OS: with a drive on Windows. The files are not there: the search reads only the index
const ROOT = upath.resolve('/bfind-project')

const NAMES = [
  '.env',
  'Makefile',
  'data/photo.JPG',
  'docs/README.md',
  'docs/guide.md',
  'src/App.test.ts',
  'src/app.ts',
  'src/components/Button.tsx',
  'src/components/button.css',
  'src/index.ts',
  'srcs/other.ts',
] as const

describe(createPathSearch.name, () => {
  const indexDirpath = makeTempDir('createPathSearch', {
    [FILE_LIST_FILENAME]: JSON.stringify(
      NAMES.map((name) => {
        return `${ROOT}/${name}`
      })
    ),
  })
  beforeAll(() => {
    vi.spyOn(process, 'cwd').mockReturnValue(ROOT)
  })
  afterAll(() => {
    vi.restoreAllMocks()
    return removeWhenFree(indexDirpath)
  })

  /**
   * The paths found, in any case unless the options say otherwise: relative to the current working directory, which is
   * the root, for those below it.
   */
  function search(options: SearchOptions): string[] {
    return createPathSearch(indexDirpath)({ caseInsensitive: true, ...options })
  }

  it('should find every path without options, in the order of the index', () => {
    expect(search({})).toEqual(NAMES)
    expect(search({ anywhereGlobs: [], ext: [] })).toEqual(NAMES)
  })

  describe('the globs found anywhere', () => {
    it('should find the paths that have every one, anywhere in them', () => {
      expect(search({ anywhereGlobs: ['src', 'index'] })).toEqual(['src/index.ts'])
      expect(search({ anywhereGlobs: ['x.t', 'src/'] })).toEqual(['src/index.ts'])
      expect(search({ anywhereGlobs: ['zzz'] })).toEqual([])
    })

    it('should read no other syntax of a glob in one', () => {
      for (const word of ['index[|]guide', '{src}', '[a]', '!(a)', '(']) {
        expect(search({ anywhereGlobs: [word] }), word).toEqual([])
      }
    })

    it('should find by a bar what either alternative finds alone, each read by itself', () => {
      const union = (...words: string[]) => {
        const found = words.flatMap((word) => {
          return search({ anywhereGlobs: [word] })
        })
        return NAMES.filter((name) => {
          return found.includes(name)
        })
      }
      expect(search({ anywhereGlobs: ['index|guide'] })).toEqual(union('index', 'guide'))
      expect(search({ anywhereGlobs: ['*.md|button'] })).toEqual([
        'docs/README.md',
        'docs/guide.md',
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ anywhereGlobs: ['src', '!app|*.css'] })).toEqual([
        'src/components/Button.tsx',
        'src/index.ts',
        'srcs/other.ts',
      ])
    })

    it('should ignore case only when the options say so', () => {
      expect(search({ anywhereGlobs: ['APP'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ anywhereGlobs: ['App'], caseInsensitive: false })).toEqual(['src/App.test.ts'])
    })

    it('should take an absolute one for the start of the whole path, also one of the cwd', () => {
      expect(search({ anywhereGlobs: [`${ROOT}/docs`] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ anywhereGlobs: [ROOT, `!${ROOT}/src`, '!docs'] })).toEqual([
        '.env',
        'Makefile',
        'data/photo.JPG',
      ])
      expect(search({ anywhereGlobs: [`${ROOT}/README`] })).toEqual([])
    })

    it('should take a backslash for a slash', () => {
      expect(search({ anywhereGlobs: ['src\\index'] })).toEqual(['src/index.ts'])
    })

    it('should leave out the paths that have one with ! before it, and want one with two', () => {
      expect(search({ anywhereGlobs: ['src/', '!components', '!test'] })).toEqual(['src/app.ts', 'src/index.ts'])
      expect(search({ anywhereGlobs: ['!!docs', '!README'] })).toEqual(['docs/guide.md'])
      expect(search({ anywhereGlobs: ['!'] })).toEqual(NAMES)
      expect(search({ anywhereGlobs: ['src/', '!APP', '!COMPONENTS'] })).toEqual(['src/index.ts'])
      expect(search({ anywhereGlobs: ['src/a', '!App'], caseInsensitive: false })).toEqual(['src/app.ts'])
    })
  })

  describe('the globs', () => {
    it('should find by a glob without a slash the files of the name, at any depth', () => {
      expect(search({ glob: ['*.md'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ glob: ['index.ts'] })).toEqual(['src/index.ts'])
      expect(search({ glob: ['index'] })).toEqual([])
      expect(search({ glob: ['src'] })).toEqual([])
      expect(search({ glob: ['.*'] })).toEqual(['.env'])
    })

    it('should find by a glob with a slash the paths below any directory', () => {
      expect(search({ glob: ['src/*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
      expect(search({ glob: ['components/*'] })).toEqual([
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ glob: ['src/**'] })).not.toContain('srcs/other.ts')
      expect(search({ glob: ['src\\index.ts'] })).toEqual(['src/index.ts'])
    })

    it('should find by a glob with a trailing slash the files below a directory of that name', () => {
      expect(search({ glob: ['components/'] })).toEqual(['src/components/Button.tsx', 'src/components/button.css'])
      expect(search({ glob: ['src/comp*/'] })).toHaveLength(2)
      expect(search({ glob: ['Makefile/'] })).toEqual([])
      expect(search({ glob: [`${ROOT}/docs/`] })).toEqual(['docs/README.md', 'docs/guide.md'])
    })

    it('should find by an absolute glob the whole paths it is of', () => {
      expect(search({ glob: [`${ROOT}/docs/*`] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ glob: [`${ROOT}/*.md`] })).toEqual([])
      expect(search({ glob: [`${ROOT}/docs`] })).toEqual([])
    })

    it('should find what every glob is of, each by any of its alternatives, and skip one without any', () => {
      expect(search({ glob: ['guide.md|*.css|', '|'] })).toEqual(['docs/guide.md', 'src/components/button.css'])
      expect(search({ glob: ['app*', '*.test.*'] })).toEqual(['src/App.test.ts'])
      // only the first ! is of the whole
      expect(search({ glob: ['guide.md|!index.ts'] })).toEqual(['docs/guide.md'])
    })

    it('should leave out what a glob with ! before it is of', () => {
      expect(search({ glob: ['!components/', '!*.test.ts|*.md', '!data/**'], anywhereGlobs: ['/'] })).toEqual([
        'src/app.ts',
        'src/index.ts',
        'srcs/other.ts',
      ])
    })

    it('should ignore case only when the options say so', () => {
      expect(search({ glob: ['APP.*'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ glob: ['APP.*'], caseInsensitive: false })).toEqual([])
      expect(search({ glob: ['*.jpg'], caseInsensitive: false })).toEqual([])
    })

    it('should find nothing, and not throw, by a glob that is not typed to its end', () => {
      for (const glob of ['[', '{a,', 'src/(', '@(a|', '[a-', '+(', '{a..', '**/(']) {
        expect(search({ glob: [glob] }), glob).toEqual([])
      }
    })
  })

  it('should find by a glob of alternatives, sets and a + what it is of, whatever is checked first', () => {
    expect(search({ glob: ['{app,index}.ts'] })).toEqual(['src/app.ts', 'src/index.ts'])
    expect(search({ glob: ['[ai]+(n|p)*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
  })

  it('should find by a glob a path without a text of it, where the library reads that as no text', () => {
    const fspaths = [`${ROOT}/ab$`, `${ROOT}/c`]
    const dirpath = makeTempDir('createPathSearch', { [FILE_LIST_FILENAME]: JSON.stringify(fspaths) })
    onTestFinished(() => {
      return removeWhenFree(dirpath)
    })
    const find = createPathSearch(dirpath)
    // the second `$` is the end, and all of the other is one set
    expect(find({ glob: ['a*$$'] })).toEqual(['ab$'])
    expect(find({ glob: ['[]b*[c]'] })).toEqual(['c'])
  })

  it('should find by a directory glob with a slash in it the files below such directories', () => {
    expect(search({ glob: ['src/components/'] })).toHaveLength(2)
    expect(search({ glob: ['src/components/Button.tsx/'] })).toEqual([])
    expect(search({ glob: ['rc/components/'] })).toEqual([])
  })

  it('should find with the results kept of the terms what a search without them finds', () => {
    const keeping = createPathSearch(indexDirpath, { keepTermResults: true })
    // one term changes at a time: its text, its kind, the case and the directory
    const searches: SearchOptions[] = [
      { anywhereGlobs: ['src', 'ap'] },
      { anywhereGlobs: ['src', 'app'] },
      { anywhereGlobs: ['src'], glob: ['app'] },
      { anywhereGlobs: ['src'], glob: ['app*'] },
      { anywhereGlobs: ['src', '!app*'] },
      { anywhereGlobs: ['App'] },
      { anywhereGlobs: ['App'], caseInsensitive: false },
      { anywhereGlobs: ['App'], cwd: `${ROOT}/docs` },
      { regex: ['md'] },
      { ext: ['md'] },
      { ext: ['!md'] },
      { anywhereGlobs: ['src', 'app'] },
    ]
    for (const options of searches) {
      const asked = { caseInsensitive: true, ...options }
      expect(keeping(asked), JSON.stringify(options)).toEqual(search(asked))
    }
  })

  describe('the regexes of the path', () => {
    it('should find the paths that every regex matches, with forward slashes', () => {
      expect(search({ regex: ['^src/[^/]+[.]ts$'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
      expect(search({ regex: ['[.]md$', 'guide'] })).toEqual(['docs/guide.md'])
    })

    it('should leave out what a regex with ! before it matches', () => {
      expect(search({ regex: ['^src/', '!component|test'] })).toEqual(['src/app.ts', 'src/index.ts'])
    })

    it('should ignore case only when the options say so', () => {
      expect(search({ regex: ['readme'] })).toEqual(['docs/README.md'])
      expect(search({ regex: ['readme'], caseInsensitive: false })).toEqual([])
    })
  })

  describe('the extensions', () => {
    it('should find the files of an extension, written with or without the dot, in any case', () => {
      expect(search({ ext: ['md'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ ext: ['.MD'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ ext: ['jpg'], caseInsensitive: false })).toEqual(['data/photo.JPG'])
    })

    it('should find the files of any of the extensions', () => {
      expect(search({ ext: ['css', '.tsx', 'jpg'] })).toEqual([
        'data/photo.JPG',
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
    })

    it('should not narrow by an extension that is empty', () => {
      expect(search({ ext: ['', '.'] })).toEqual(NAMES)
    })

    it('should not take a part of an extension, nor the name of a file without one, nor alternatives', () => {
      expect(search({ ext: ['ts'] })).not.toContain('src/components/Button.tsx')
      expect(search({ ext: ['env', 'makefile'] })).toEqual([])
      expect(search({ ext: ['css|tsx'] })).toEqual([])
    })
  })

  describe('the extensions to ignore, with ! before them', () => {
    it('should leave out the files of any of them, and keep those without an extension', () => {
      expect(search({ ext: ['!ts', '!tsx', '!.MD', '!css'] })).toEqual(['.env', 'Makefile', 'data/photo.JPG'])
      expect(search({ ext: ['ts', 'md', '!ts'] })).toEqual(['docs/README.md', 'docs/guide.md'])
    })

    it('should ignore nothing by an extension that is empty', () => {
      expect(search({ ext: ['!', '!.'] })).toEqual(NAMES)
    })
  })

  describe('the directory', () => {
    it('should find only what is in the directory or below it, not in one that starts with its name', () => {
      const inSrc = NAMES.filter((name) => {
        return name.startsWith('src/')
      })
      expect(search({ cwd: `${ROOT}/src` })).toEqual(inSrc)
      expect(search({ cwd: `${ROOT}/src/` })).toEqual(inSrc)
      expect(search({ cwd: `${ROOT}/sr` })).toEqual([])
    })

    it('should take a directory that is not absolute from the current working directory', () => {
      expect(search({ cwd: 'docs' })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ cwd: '.' })).toEqual(NAMES)
    })

    it('should look for globs and regexes only in the part of a path below the directory', () => {
      expect(search({ cwd: `${ROOT}/src`, anywhereGlobs: ['src'] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, anywhereGlobs: ['index'] })).toEqual(['src/index.ts'])
      expect(search({ cwd: `${ROOT}/src`, glob: ['components/*'] })).toHaveLength(2)
      expect(search({ cwd: `${ROOT}/src`, glob: ['src/*'] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, glob: ['src/'] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, regex: ['^index'] })).toEqual(['src/index.ts'])
    })

    it('should look for what is absolute in all of the path', () => {
      expect(search({ cwd: `${ROOT}/src`, glob: [`${ROOT}/src/*.ts`] })).toHaveLength(3)
      expect(search({ cwd: `${ROOT}/src`, glob: [`${ROOT}/docs/*`] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, anywhereGlobs: [`${ROOT}/src/i`] })).toEqual(['src/index.ts'])
    })

    it('should leave out only by the part of a path below the directory', () => {
      const anywhereGlobs = ['!src', '!bfind', '!test']
      expect(search({ cwd: `${ROOT}/src`, anywhereGlobs, glob: ['!components/', `!${ROOT}/src/a*`] })).toEqual([
        'src/index.ts',
      ])
    })
  })

  describe('the paths given', () => {
    const ROOT_PATHS = NAMES.map((name) => {
      return `${ROOT}/${name}`
    })

    /** The paths found with `cwd` as the current working directory. */
    function searchIn(cwd: string, options: SearchOptions, index = indexDirpath): string[] {
      vi.mocked(process.cwd).mockReturnValue(cwd)
      try {
        return createPathSearch(index)({ caseInsensitive: true, ...options })
      } finally {
        vi.mocked(process.cwd).mockReturnValue(ROOT)
      }
    }

    it('should search only the current working directory, and give the paths relative to it', () => {
      expect(searchIn(`${ROOT}/docs`, {})).toEqual(['README.md', 'guide.md'])
      expect(searchIn(`${ROOT}/sr`, {})).toEqual([])
    })

    it('should give a path below the current working directory relative to it, also by another directory', () => {
      expect(search({ cwd: `${ROOT}/docs` })).toEqual(['docs/README.md', 'docs/guide.md'])
    })

    it('should give a path that is not below the current working directory absolute, and none with ..', () => {
      expect(searchIn(`${ROOT}/src`, { cwd: ROOT, regex: ['guide|index'] })).toEqual([
        `${ROOT}/docs/guide.md`,
        'index.ts',
      ])
      expect(searchIn(`${ROOT}/src`, { cwd: `${ROOT}/docs` })).toEqual([
        `${ROOT}/docs/README.md`,
        `${ROOT}/docs/guide.md`,
      ])
    })

    it('should give every path absolute when asked to, and search the same ones', () => {
      expect(search({ absolute: true })).toEqual(ROOT_PATHS)
      expect(search({ absolute: false })).toEqual(NAMES)
      expect(searchIn(`${ROOT}/docs`, { absolute: true })).toEqual([
        `${ROOT}/docs/README.md`,
        `${ROOT}/docs/guide.md`,
      ])
    })

    it('should give the paths relative to a root of a drive', () => {
      const drive = upath.resolve('/')
      expect(searchIn(drive, { anywhereGlobs: ['src/index'] })).toEqual([
        `${ROOT.slice(drive.length)}/src/index.ts`,
      ])
    })

    it('should search a directory reached through a link as the one it leads to', () => {
      const real = makeTempDir('createPathSearch', { 'target/a.ts': '' })
      onTestFinished(() => {
        return removeWhenFree(real)
      })
      const link = `${real}/link`
      // A junction on Windows, which needs no right to it as a link does
      fs.symlinkSync(`${real}/target`, link, 'junction')
      const index = makeTempDir('createPathSearch', {
        [FILE_LIST_FILENAME]: JSON.stringify([`${real}/target/a.ts`]),
      })
      onTestFinished(() => {
        return removeWhenFree(index)
      })
      expect(searchIn(link, {}, index)).toEqual(['a.ts'])
      expect(searchIn(ROOT, { cwd: link }, index)).toEqual([`${real}/target/a.ts`])
    })

    it.runIf(isWindows())('should ignore the case of the current working directory, as Windows does', () => {
      expect(searchIn(`${ROOT}/DOCS`, {})).toEqual(['README.md', 'guide.md'])
    })

    describe('on other drives and shares', () => {
      const OTHERS = ['Z:/work/a.ts', '//server/share/work/b.ts', '//server/share/work/-r.ts']
      const others = makeTempDir('createPathSearch', { [FILE_LIST_FILENAME]: JSON.stringify(OTHERS) })
      afterAll(() => {
        return removeWhenFree(others)
      })

      it.runIf(isWindows())('should give a path of another drive absolute (Windows has drives)', () => {
        expect(searchIn(ROOT, { cwd: 'Z:/' }, others)).toEqual(['Z:/work/a.ts'])
        expect(searchIn('Z:\\work', {}, others)).toEqual(['a.ts'])
      })

      it.runIf(isWindows())('should give the paths below a share relative to it (Windows has UNC paths)', () => {
        expect(searchIn('\\\\server\\share', {}, others)).toEqual(['work/b.ts', 'work/-r.ts'])
        expect(searchIn('\\\\server\\share\\work', {}, others)).toEqual(['b.ts', '-r.ts'])
      })
    })
  })

  it('should find what every option given asks for', () => {
    const options = {
      anywhereGlobs: ['app', '!index'],
      glob: ['*.ts'],
      ext: ['ts', '!css'],
      cwd: `${ROOT}/src`,
    }
    expect(search(options)).toEqual(['src/App.test.ts', 'src/app.ts'])
  })

  it('should take the case of each search of one index', () => {
    const find = createPathSearch(indexDirpath)
    const foundBy = (caseInsensitive?: boolean) => {
      return find({ anywhereGlobs: ['App'], caseInsensitive })
    }
    expect([foundBy(), foundBy(true), foundBy(false)]).toEqual([
      ['src/App.test.ts'],
      ['src/App.test.ts', 'src/app.ts'],
      ['src/App.test.ts'],
    ])
  })
})
