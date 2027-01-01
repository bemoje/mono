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
    expect(search({ filepath: [], ext: [] })).toEqual(NAMES)
  })

  describe('the globs of the path', () => {
    it('should find the paths that have every plain glob, anywhere in them', () => {
      expect(search({ filepath: ['src', 'index'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['x.t', 'src/'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['zzz'] })).toEqual([])
    })

    it('should find a glob by any of its alternatives, and skip a glob without one', () => {
      expect(search({ filepath: ['index|guide', '|'] })).toEqual(['docs/guide.md', 'src/index.ts'])
      expect(search({ filepath: ['guide|src/*.tsx|*.css'] })).toEqual([
        'docs/guide.md',
        'src/components/button.css',
      ])
    })

    it('should ignore case only when the options say so', () => {
      expect(search({ filepath: ['APP'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ filepath: ['App'], caseInsensitive: false })).toEqual(['src/App.test.ts'])
      expect(search({ filepath: ['*.jpg'] })).toEqual(['data/photo.JPG'])
      expect(search({ filepath: ['*.jpg'], caseInsensitive: false })).toEqual([])
    })

    it('should match a glob with wildcards to the end of the path, at any depth', () => {
      expect(search({ filepath: ['*.md'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ filepath: ['*.ts'] })).not.toContain('src/components/Button.tsx')
      expect(search({ filepath: ['components/*'] })).toEqual([
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ filepath: ['src/*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
      expect(search({ filepath: ['src/**'] })).not.toContain('srcs/other.ts')
      expect(search({ filepath: ['sr*'] })).toEqual([])
    })

    it('should match an absolute glob from the root of the path', () => {
      expect(search({ filepath: [`${ROOT}/docs/*`] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ filepath: [`${ROOT}/*.md`] })).toEqual([])
    })

    it('should find a plain absolute glob at the start of the path, also one of the cwd', () => {
      expect(search({ filepath: [`${ROOT}/docs`] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ filepath: [ROOT, `!${ROOT}/src`, '!docs'] })).toEqual(['.env', 'Makefile', 'data/photo.JPG'])
    })

    it('should match names that start with a dot, and take backslashes for slashes', () => {
      expect(search({ filepath: ['.*'] })).toEqual(['.env'])
      expect(search({ filepath: ['src\\*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
      expect(search({ filepath: ['src\\index'] })).toEqual(['src/index.ts'])
    })

    it('should find nothing, and not throw, by a glob that is not typed to its end', () => {
      for (const glob of ['[', '(', '{a,', 'src/(', '!(', '@(a|', '[a-', '+(', '{a..', '**/(']) {
        expect(search({ filepath: [glob] }), glob).toEqual([])
      }
      // `!(` begins a glob of its own (`!(a)`), not one to ignore
      for (const glob of ['[', '{a,', 'src/(', '!(', '@(a|', '[a-', '+(', '{a..', '**/(']) {
        expect(search({ filepath: ['src', `!${glob}`] }), glob).toHaveLength(6)
      }
    })

    it('should find the paths that have every glob, plain or not', () => {
      expect(search({ filepath: ['app', '*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ filepath: ['docs', '*.ts'] })).toEqual([])
    })
  })

  describe('the globs to ignore, with ! before them', () => {
    it('should leave out the paths that have any of them, plain or not', () => {
      expect(search({ filepath: ['src/', '!components', '!*.test.ts'] })).toEqual(['src/app.ts', 'src/index.ts'])
      expect(search({ filepath: ['!*.ts', '!*.tsx', 'src'] })).toEqual(['src/components/button.css'])
      expect(search({ filepath: ['src/', '!components|app'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['!src', '!docs', '!data'] })).toEqual(['.env', 'Makefile'])
    })

    it('should ignore nothing by a glob without an alternative', () => {
      expect(search({ filepath: ['!', '!|'] })).toEqual(NAMES)
    })

    it('should want a glob with two !', () => {
      expect(search({ filepath: ['!!docs'] })).toEqual(['docs/README.md', 'docs/guide.md'])
    })

    it('should ignore case only when the options say so', () => {
      expect(search({ filepath: ['src/', '!APP', '!COMPONENTS'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['src/a', '!App'], caseInsensitive: false })).toEqual(['src/app.ts'])
    })
  })

  describe('the globs of the name', () => {
    it('should find the files whose name has every glob: a plain one anywhere in it, one with wildcards whole', () => {
      expect(search({ basename: ['app'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ basename: ['*.test.ts'] })).toEqual(['src/App.test.ts'])
      expect(search({ basename: ['app', '*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ basename: ['*.t'] })).toEqual([])
    })

    it('should not take a part of the path that is no name of the file', () => {
      expect(search({ basename: ['src'] })).toEqual([])
      expect(search({ basename: ['components/*'] })).toEqual([])
      expect(search({ basename: ['docs|guide'] })).toEqual(['docs/guide.md'])
    })

    it('should leave out a file whose name has any glob with ! before it', () => {
      expect(search({ filepath: ['src/'], basename: ['!*.test.*', '!index'] })).toEqual([
        'src/app.ts',
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ filepath: ['docs'], basename: ['!readme'] })).toEqual(['docs/guide.md'])
    })

    it('should ignore case only when the options say so, and not mind the directory searched', () => {
      expect(search({ basename: ['BUTTON'] })).toEqual(['src/components/Button.tsx', 'src/components/button.css'])
      expect(search({ basename: ['Button'], caseInsensitive: false })).toEqual(['src/components/Button.tsx'])
      expect(search({ cwd: `${ROOT}/src`, basename: ['*.ts'] })).toEqual([
        'src/App.test.ts',
        'src/app.ts',
        'src/index.ts',
      ])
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

    it('should look for the globs only in the part of a path below the directory', () => {
      expect(search({ cwd: `${ROOT}/src`, filepath: ['src'] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['index'] })).toEqual(['src/index.ts'])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['components/*'] })).toEqual([
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['src/*'] })).toEqual([])
    })

    it('should look for an absolute glob in all of the path', () => {
      expect(search({ cwd: `${ROOT}/src`, filepath: [`${ROOT}/src/*.ts`] })).toHaveLength(3)
      expect(search({ cwd: `${ROOT}/src`, filepath: [`${ROOT}/docs/*`] })).toEqual([])
    })

    it('should ignore only by the part of a path below the directory', () => {
      expect(search({ cwd: `${ROOT}/src`, filepath: ['!src', '!bfind', '!test'] })).toEqual([
        'src/app.ts',
        'src/components/Button.tsx',
        'src/components/button.css',
        'src/index.ts',
      ])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['!components/*', `!${ROOT}/src/a*`] })).toEqual([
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
      expect(searchIn(`${ROOT}/src`, { cwd: ROOT, filepath: ['guide|index'] })).toEqual([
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
      expect(searchIn(drive, { filepath: ['src/index'] })).toEqual([`${ROOT.slice(drive.length)}/src/index.ts`])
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
      filepath: ['app', '*.ts', '!index'],
      ext: ['ts', '!css'],
      cwd: `${ROOT}/src`,
    }
    expect(search(options)).toEqual(['src/App.test.ts', 'src/app.ts'])
  })

  it('should take the case of each search of one index', () => {
    const find = createPathSearch(indexDirpath)
    const foundBy = (caseInsensitive?: boolean) => {
      return find({ filepath: ['App'], caseInsensitive })
    }
    expect([foundBy(), foundBy(true), foundBy(false)]).toEqual([
      ['src/App.test.ts'],
      ['src/App.test.ts', 'src/app.ts'],
      ['src/App.test.ts'],
    ])
  })
})
