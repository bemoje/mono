import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasRemovedWord } from '../../../src/actions/search/removedOptions'
import { hintForRemoved } from '../../../src/actions/search/removedOptions'
import { it } from 'vitest'

describe(hintForRemoved.name, () => {
  it.each([
    ['-A', 'Write -a for -A.'],
    ['-I', 'Write --no-interactive for -I.'],
    ['-N', 'Write --no-line-numbers for -N.'],
    ['--action', 'Write --open, --pipe or --clip [paths|command] for --action.'],
    ['-R', 'Remove -R: paths are relative to the current working directory, which is searched, by default.'],
    ['--no-relative', 'Remove --no-relative: -a shows full paths, and -c searches another directory.'],
    ['+docs', 'Write -p docs for +docs.'],
    ['copyPaths', '-a is --absolute now: write --clip paths for -a copyPaths.'],
    ['copyCommand', '-a is --absolute now: write --clip command for -a copyCommand.'],
    ['openInEditor', '-a is --absolute now: write --open code, or your editor for -a openInEditor.'],
    ['openWithDefaultApp', '-a is --absolute now: write --open for -a openWithDefaultApp.'],
    ['savePreset', '-a is --absolute now: write --save-preset <name> on the command line for -a savePreset.'],
    ['print', '-a is --absolute now: write --pipe for -a print.'],
  ])('should say what to write for %s', (word, hint) => {
    expect(hintForRemoved(word)).toBe(hint)
  })

  it('should say nothing for a word that is not gone', () => {
    for (const word of ['docs', '-a', '--clip', '+', '-x']) {
      expect(hintForRemoved(word), word).toBeUndefined()
    }
  })
})

describe(hasRemovedWord.name, () => {
  it.each([
    'src -R',
    '--relative -t x',
    '-f x --no-relative',
    'src -A',
    '-I src',
    'src -N',
    '--action print',
    'src --action=copyPaths',
    '-a openInEditor',
    'src -a copyCommand',
    '-a print openWithDefaultApp',
    '-a=savePreset src',
    'src +docs',
  ])('should find a word that is gone in %s', (line) => {
    expect(hasRemovedWord(line, ['docs'])).toBe(true)
  })

  it.each([
    '',
    'src index',
    '-a print',
    '-a src -n',
    `-t '-A  -R'`,
    '--text=-A',
    '+page.svelte',
    '-a -t copyPaths',
    '-f copyPaths',
    '-n +docs-x',
  ])('should find none in %s', (line) => {
    expect(hasRemovedWord(line, ['docs'])).toBe(false)
  })
})
