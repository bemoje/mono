import { Command } from '@bemoje/cli/Command'
import { addRemovedOptions } from '../../../src/actions/search/removedOptions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasRemovedWord } from '../../../src/actions/search/removedOptions'
import { hintForRemoved } from '../../../src/actions/search/removedOptions'
import { it } from 'vitest'

describe(hintForRemoved.name, () => {
  it.each([
    ['-f', 'For -f, write the word alone, or -g for one with | [ ] or { }.'],
    ['--filepath', 'For --filepath, write the word alone, or -g for one with | [ ] or { }.'],
    ['-b', "For -b, write -g, where a glob with no / is of the name: '*word*' is a name with the word."],
    [
      '--basename',
      "For --basename, write -g, where a glob with no / is of the name: '*word*' is a name with the word.",
    ],
    ['--text', '--text is gone: write -t or --content-regex.'],
    ['-A', '-A is gone: write -a.'],
    ['-I', '-I is gone: write --no-interactive.'],
    ['-N', '-N is gone: write --no-line-numbers.'],
    ['--action', '--action is gone: write --open, --pipe or --clip [paths|command].'],
    ['-R', 'Remove -R: paths are relative to the current working directory, which is searched, by default.'],
    ['--no-relative', 'Remove --no-relative: -a shows full paths, and -c searches another directory.'],
    ['+docs', '+docs is gone: write -p docs.'],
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
    'src -b x',
    '--text=a',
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
    '--content-regex=-A',
    '+page.svelte',
    '-a -t copyPaths',
    '-g copyPaths',
    '-n +docs-x',
  ])('should find none in %s', (line) => {
    expect(hasRemovedWord(line, ['docs'])).toBe(false)
  })
})

describe(addRemovedOptions.name, () => {
  const search = () => {
    return addRemovedOptions(new Command('search'))
      .addOption('-n, --line-numbers')
      .setAction(() => {})
  }

  it.each([
    [['-f', 'src'], 'For -f, write the word alone'],
    [['--filepath=src'], 'For --filepath, write the word alone'],
    [['-n', '-b', 'a', 'b'], 'For -b, write -g'],
    [['--basename'], 'For --basename, write -g'],
    [['--text', 'a'], '--text is gone: write -t or --content-regex.'],
  ])('should answer %j with what to write', async (words, hint) => {
    await expect(search().parseArgv(words).execute()).rejects.toThrow(hint)
  })

  it('should keep them out of the help', () => {
    expect(search().renderHelp()).not.toMatch(/filepath|basename|--text/)
  })
})
