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
    return movedSearchLine(line, { search: searchCommand(), presetNames: ['docs'] })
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
  ])('should move %j', (line, moved) => {
    expect(movedOf(line)).toBe(moved)
  })

  it('should find an absolute text anywhere too, where what is below can have it', () => {
    platform.isWindows = false
    const moved = ['-f /a', '-f //a'].map(movedOf)
    platform.isWindows = true
    expect(moved).toEqual(['--glob /a*{,/**}|*/a*{,/**}', '//a'])
  })
})
