import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { movedIgnoreListsOf } from '../src/movedIgnoreListsOf'
import { vi } from 'vitest'

const platform = vi.hoisted(() => {
  return { isWindows: true }
})

vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return platform.isWindows
    },
  }
})

describe(movedIgnoreListsOf.name, () => {
  it.each([
    // what matched nothing is left out, or it would match now
    ['ignoreDirnamesGlob', 'a/', []],
    ['ignoreDirpathsGlob', 'C:/a/', []],
    ['ignoreDirpathsGlob', 'src/tmp', []],
    ['ignoreFilepathsGlob', '*.log', []],
    ['ignoreFileExtensionsGlob', 'd.ts', []],
    ['ignoreFileExtensionsGlob', '', []],
    // what was of a name stays one
    ['ignoreDirnamesGlob', '**/a', ['a/']],
    ['ignoreFilenamesGlob', 'x/**', ['x']],
    ['ignoreFilepathsGlob', '**', ['**']],
    // plain parentheses were a group
    ['ignoreDirpathsGlob', 'C:/Program Files (x86)', ['C:/Program Files x86/']],
    ['ignoreFilenamesGlob', 'a(1)', ['a1']],
    // the last dot of a name, which has something before it
    ['ignoreFileExtensionsGlob', '*', ['?*.+([^.])']],
    ['ignoreFileExtensionsGlob', 'j?*', ['?*.j[^.]*([^.])']],
    ['ignoreFileExtensionsGlob', '{js,ts}', ['?*.{js,ts}']],
    ['ignoreFileExtensionsGlob', '[ch]pp', ['?*.[ch]pp']],
  ])('should move %s %j as what it matched', (list, glob, ignore) => {
    expect(movedIgnoreListsOf({ [list]: [glob] })).toMatchObject({ ignore, problems: [] })
  })

  it('should write an extension in any case where the platform matches the case', () => {
    platform.isWindows = false
    const lists = { ignoreFileExtensionsGlob: ['js', '[a-c]x', '[!x]'] }
    expect(movedIgnoreListsOf(lists).ignore).toEqual(['?*.[jJ][sS]', '?*.[a-cA-C][xX]', '?*.[!xX]'])
    platform.isWindows = true
  })

  it.each([
    ['ignoreDirpathsGlob', ['C:\\a'], 'backslash'],
    ['ignoreFilenamesGlob', ['a/b'], 'of a path now'],
    ['ignoreFilepathsGlob', ['*/tmp'], 'neither absolute nor starts with'],
    ['ignoreFileExtensionsGlob', ['!(js)'], ''],
    ['ignoreFileExtensionsGlob', ['{js,d.ts}'], 'cannot be written'],
    ['ignoreFileExtensionsGlob', ['**'], 'without an extension'],
    ['ignoreFilepathsGlob', ['**.js'], 'neither absolute nor starts with'],
    ['ignoreDirnamesGlob', 'tmp', 'no list of globs'],
    ['ignoreFilepathsRegex', 'x', 'no list of regexes'],
    ['ignoreDirpathsRegex', ['x'], 'a directory named x is /x/$'],
    ['ignoreFileExtensionsRegex', 'x', 'ignoreRegex'],
  ])('should tell why %s %j cannot be moved', (list, written, why) => {
    const { problems } = movedIgnoreListsOf({ [list]: written })
    // `!(` is of the glob itself, and no negation
    expect(problems).toEqual([{ list, problem: expect.stringContaining(why) }])
  })

  it.each([
    ['a file that another list ignores', { ignoreFilenamesGlob: ['!a.log'], ignoreFileExtensionsGlob: ['log'] }],
    ['a directory that another list ignores', { ignoreFilenamesGlob: ['!a'], ignoreDirnamesGlob: ['a'] }],
    ['one of the other list of directories', { ignoreDirnamesGlob: ['!b'], ignoreDirpathsGlob: ['C:/a/b'] }],
    ['anything below a path', { ignoreDirnamesGlob: ['!b'], ignoreDirpathsGlob: ['C:/a/**'] }],
    ['a name that two wildcards may share', { ignoreFilenamesGlob: ['!a*'], ignoreFileExtensionsGlob: ['*'] }],
    ['one of braces', { ignoreFilenamesGlob: ['!.cache'], ignoreDirnamesGlob: ['{.,}cache'] }],
    ['what a regex ignores', { ignoreFilenamesGlob: ['!a'], ignoreFilepathsRegex: ['/gen/'] }],
  ])('should not move a ! that would take out %s', (_what, lists) => {
    expect(movedIgnoreListsOf(lists).problems).toEqual([
      expect.objectContaining({ problem: expect.stringContaining('would now also take out') }),
    ])
  })

  it.each([
    ['of its own list alone', { ignoreDirnamesGlob: ['.*', '!.github'] }],
    ['of no name that the others have', { ignoreDirnamesGlob: ['!.github'], ignoreDirpathsGlob: ['?:/Recovery'] }],
    ['of directories, which takes no file', { ignoreDirnamesGlob: ['!a'], ignoreFilenamesGlob: ['a'] }],
    ['of an extension', { ignoreFileExtensionsGlob: ['*', '!ts'], ignoreDirnamesGlob: ['{.,}cache'] }],
    ['of the regexes of its own list', { ignoreFilepathsGlob: ['!**/a'], ignoreFilepathsRegex: ['/gen/'] }],
  ])('should move a ! that takes out %s', (_what, lists) => {
    expect(movedIgnoreListsOf(lists).problems).toEqual([])
  })
})
