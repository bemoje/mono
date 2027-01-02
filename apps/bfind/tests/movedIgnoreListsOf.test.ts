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
    // a `|` that was a character stays one, and of what was either each is moved
    ['ignoreDirnamesGlob', 'a|b', ['a[|]b/']],
    ['ignoreDirpathsGlob', '**/a|C:/b', ['**/a/', 'C:/b/']],
    // a `**` after the first took no slash
    ['ignoreDirpathsGlob', '**/a|**/b', ['**/a/', '?:/b/']],
    ['ignoreDirnamesGlob', '{a,b}|**/c', ['{a,b}/']],
    ['ignoreDirpathsGlob', '**/a|b', ['**/a/']],
    ['ignoreDirpathsGlob', 'src|lib', []],
    ['ignoreFilenamesGlob', '*.log|*.tmp', ['*.log', '*.tmp']],
    ['ignoreFileExtensionsGlob', 'js|ts', ['?*.js[|]ts']],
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
    const lists = { ignoreFileExtensionsGlob: ['js', '[a-c]x'] }
    expect(movedIgnoreListsOf(lists).ignore).toEqual(['?*.[jJ][sS]', '?*.[a-cA-C][xX]'])
    platform.isWindows = true
  })

  it.each([
    ['ignoreDirpathsGlob', ['C:\\a'], 'backslash'],
    ['ignoreDirnamesGlob', ['x[a|b]'], 'a set with a |'],
    ['ignoreFilenamesGlob', ['a/b'], 'of a path now'],
    ['ignoreDirnamesGlob', ['**/!a'], 'of a path now'],
    ['ignoreFilepathsGlob', ['*/tmp'], 'neither absolute nor starts with'],
    ['ignoreFileExtensionsGlob', ['{js,d.ts}'], 'cannot be written'],
    ['ignoreFileExtensionsGlob', ['**'], 'without an extension'],
    ['ignoreFilepathsGlob', ['**.js'], 'neither absolute nor starts with'],
    ['ignoreDirnamesGlob', 'tmp', 'not a list of globs'],
    ['ignoreFilepathsRegex', 'x', 'not a list of regexes'],
    ['ignoreDirpathsRegex', ['x'], 'a directory named x is /x/$'],
    ['ignoreFileExtensionsRegex', 'x', 'ignoreRegex'],
  ])('should tell why %s %j cannot be moved', (list, written, why) => {
    const { problems } = movedIgnoreListsOf({ [list]: written })
    expect(problems).toEqual([{ list, problem: expect.stringContaining(why) }])
  })

  it.each([
    ['ignoreFilenamesGlob', ['!a']],
    ['ignoreFilepathsGlob', ['!**/a']],
    ['ignoreFileExtensionsGlob', ['*', '!ts']],
    ['ignoreFilenamesGlob', ['!(a)']],
    ['ignoreFilepathsGlob', ['**/!(a)']],
    ['ignoreFileExtensionsGlob', ['!(js)']],
    ['ignoreFilenamesGlob', ['[!a]*']],
    ['ignoreFilepathsGlob', ['**/[^a]*']],
    ['ignoreFileExtensionsGlob', ['[!x]']],
  ])('should not move %s %j, which says all but some files', (list, written) => {
    const problem = expect.stringContaining('`name` beside `!name/`')
    expect(movedIgnoreListsOf({ [list]: written }).problems).toEqual([{ list, problem }])
  })

  it.each(['ignoreDirnamesGlob', 'ignoreDirpathsGlob'])(
    'should not move a ! of %s of the first layout, where it meant all but that',
    (list) => {
      const lists = { [list]: ['!**/a'] }
      const problem = expect.stringContaining('now takes back out')
      expect(movedIgnoreListsOf(lists, { namesAtTop: [list] }).problems).toEqual([{ list, problem }])
      expect(movedIgnoreListsOf(lists).problems).toEqual([])
    }
  )

  it('should move a negated set of directories, which was of its characters and `!`, and a !! of the first layout', () => {
    const lists = { ignoreDirnamesGlob: ['[!a]x', '!!b', '!(c)'] }
    const moved = movedIgnoreListsOf(lists, { namesAtTop: ['ignoreDirnamesGlob'] })
    expect(moved).toMatchObject({ ignore: ['[a!]x/', 'b/', '!(c)/'], problems: [] })
  })

  it.each([
    ['one of the other list of directories', { ignoreDirnamesGlob: ['!b'], ignoreDirpathsGlob: ['C:/a/b'] }],
    ['anything below a path', { ignoreDirnamesGlob: ['!b'], ignoreDirpathsGlob: ['C:/a/**'] }],
    ['a name that two wildcards may share', { ignoreDirnamesGlob: ['!a*'], ignoreDirpathsGlob: ['C:/b*'] }],
    ['one of braces', { ignoreDirnamesGlob: ['!.cache'], ignoreDirpathsGlob: ['**/{.,}cache'] }],
    ['one of a path in braces', { ignoreDirnamesGlob: ['!b'], ignoreDirpathsGlob: ['**/{a/b,c}'] }],
  ])('should not move a ! of directories that would take out %s', (_what, lists) => {
    expect(movedIgnoreListsOf(lists).problems).toEqual([
      expect.objectContaining({ problem: expect.stringContaining('would now also take out') }),
    ])
  })

  it.each([
    ['of its own list alone', { ignoreDirnamesGlob: ['.*', '!.github'] }],
    ['of no name that the others have', { ignoreDirnamesGlob: ['!.github'], ignoreDirpathsGlob: ['?:/Recovery'] }],
    ['of directories, which takes no file', { ignoreDirnamesGlob: ['!a'], ignoreFilenamesGlob: ['a'] }],
  ])('should move a ! that takes out %s', (_what, lists) => {
    expect(movedIgnoreListsOf(lists).problems).toEqual([])
  })
})
