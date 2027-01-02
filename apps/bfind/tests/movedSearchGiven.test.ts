import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { movedSearchLine } from '../src/movedSearchLine'
import { searchCommand } from './helpers/searchCommand'
import { vi } from 'vitest'
import { movedSearchGiven } from '../src/movedSearchGiven'

await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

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

describe(movedSearchGiven.name, () => {
  const movedOf = (line: string) => {
    return movedSearchLine(line, { search: searchCommand(), presetNames: ['docs'] }).line
  }

  it.each([
    // a text without wildcards stays without an option, and a `!` stays with it
    ['-f src !test', 'src !test'],
    [`-f 'x|' !!y`, 'x y'],
    // wildcards are a glob, of the name or of a path as before
    [`-f '*.ts' 'src/**' '!a?'`, `--glob *.ts src/** !a?`],
    // an alternative without wildcards was found anywhere
    [`-f '*.md|read'`, '--glob *.md|*read*{,/**}'],
    [`-f 'C:/a|x'`, '--glob C:/a*{,/**}|*x*{,/**}'],
    // without an option it is found, which a glob of before found nothing by
    [`-f 'a*/'`, '--glob !**'],
    [`-f '!a*/' x`, 'x'],
    [`-f '?:/a*'`, '--glob !**'],
    [`-b '**/x.*' 'y/**' 'C:/*'`, '--glob x.* y !**'],
    [`-b '!a/b' c`, '--glob *c*'],
    ['-f "|" -b ""', ''],
    // what a glob reads, and a `!` within a value, was a text
    [`-f 'a)|[b'`, '--glob *a[)]*{,/**}|*[[]b*{,/**}'],
    [`-f '|!a' 'x*|!b?'`, '--glob *!a*{,/**} x*|**/!b?'],
    // plain to a glob, and with a wildcard that now counts
    [`-f '{*' '[?'`, '--glob *[{][*]*{,/**} *[[][?]*{,/**}'],
    // a plus after a set would repeat it
    [`-f '{+*'`, '--glob *[{][+][*]*{,/**}'],
    // a glob to the library alone, which would else be an exact name
    [`-f '(b+'`, '--glob **/(b+'],
    // a repeated group is no plain parentheses, and a name may end in a dot
    [`-f '(b)+'`, '--glob **/(b)+'],
    [`-b '.env.'`, '--glob *.env[.]*'],
    // the library found no name by this
    [`-b 'a*/**'`, '--glob !**'],
    ['-f /a/(b', '--glob /a/(b'],
  ])('should move %j', (line, moved) => {
    expect(movedOf(line)).toBe(moved)
  })

  it.each([
    // an absolute glob to the library alone, which nothing else reads so
    [`-f 'C:/(b+' src`, 'C:/(b+'],
    [`-f 'C:/a)(b|x'`, 'C:/a)(b|x'],
    // a name cannot be said to have a slash, or to stop stars at one
    [`-b '[a/]+'`, '[a/]+'],
    [`-b ')**'`, ')**'],
    // what finds nothing was text of the path too, without which it is too little
    [`-b '/|a'`, '/|a'],
  ])('should leave %j as it is, naming the value that cannot be moved', (line, value) => {
    const moved = movedSearchLine(line, { search: searchCommand(), presetNames: [] })
    expect(moved).toEqual({ line, unwritable: [value] })
  })

  it('should find an absolute text anywhere too, where what is below can have it', () => {
    platform.isWindows = false
    const moved = ['-f /a', '-f //a'].map(movedOf)
    platform.isWindows = true
    expect(moved).toEqual(['--glob /a*{,/**}|*/a*{,/**}', '//a'])
  })
})
