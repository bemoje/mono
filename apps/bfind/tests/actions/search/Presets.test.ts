import { Presets } from '../../../src/actions/search/Presets'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { searchOptions } from '../../helpers/searchCommand'

const presetsOf = (textByName: Record<string, string>) => {
  return new Presets(textByName, searchOptions)
}

describe(Presets.name, () => {
  describe(Presets.prototype.wordsOf.name, () => {
    it('should give the words of each preset of the names, in their order', () => {
      const presets = presetsOf({ docs: '-f docs  -e md', src: ' -f !test ' })
      expect(presets.wordsOf(['+docs', '+src'])).toEqual(['-f', 'docs', '-e', 'md', '-f', '!test'])
      expect(presets.wordsOf(['+src', '+src'])).toEqual(['-f', '!test', '-f', '!test'])
      expect(presets.wordsOf([])).toEqual([])
    })

    it('should throw for a name that is no preset, saying which there are and how a glob is given', () => {
      expect(() => {
        return presetsOf({ docs: '', ts: '' }).wordsOf(['+src'])
      }).toThrow('+src is no preset: the presets are +docs, +ts. A glob of the path is given by -f.')
      expect(() => {
        return presetsOf({ docs: '' }).wordsOf(['docs'])
      }).toThrow('docs is no preset: the presets are +docs.')
      expect(() => {
        return presetsOf({}).wordsOf(['+src'])
      }).toThrow('+src is no preset: the config has none (presets). A glob of the path is given by -f.')
    })

    it('should not take a name of an object for a preset', () => {
      expect(() => {
        return presetsOf({}).wordsOf(['+constructor'])
      }).toThrow('+constructor is no preset')
    })
  })

  describe(Presets.prototype.assertValid.name, () => {
    it('should not throw when every preset has options and their values only', () => {
      expect(() => {
        return presetsOf({ ts: '-e ts tsx', src: '-A -c -t ^a\\sb', none: '' }).assertValid()
      }).not.toThrow()
    })

    it('should throw for a word that is no option of a search nor the value of one, as the name of a preset', () => {
      expect(() => {
        return presetsOf({ ts: '-e ts', src: 'ts -f src' }).assertValid()
      }).toThrow('The preset src has ts, which is no option of a search nor the value of one.')
      expect(() => {
        return presetsOf({ docs: '-A docs' }).assertValid()
      }).toThrow('The preset docs has docs, which is no option of a search nor the value of one.')
      expect(() => {
        return presetsOf({ docs: '-l -f docs' }).assertValid()
      }).toThrow('The preset docs has -l, which is no option of a search nor the value of one.')
    })
  })

  describe(Presets.prototype.splitTyped.name, () => {
    it('should take a word of @ and the name of a preset for it, wherever it is typed', () => {
      const presets = presetsOf({ docs: '', ts: '' })
      expect(presets.splitTyped(['+docs', 'src', '-t', 'x', '+ts'])).toEqual({
        presets: ['+docs', '+ts'],
        others: ['src', '-t', 'x'],
      })
    })

    it('should leave a word of + and what names no preset, as +types, and a name without +', () => {
      expect(presetsOf({ docs: '' }).splitTyped(['+types', '+', 'docs', 'a+docs'])).toEqual({
        presets: [],
        others: ['+types', '+', 'docs', 'a+docs'],
      })
    })
  })

  it('should give the presets as they are typed', () => {
    expect(presetsOf({ docs: '', ts: '' }).typedNames()).toEqual(['+docs', '+ts'])
  })

  describe(Presets.prototype.optionsOf.name, () => {
    it('should read the words with those of the presets typed, wherever those are typed', () => {
      const presets = presetsOf({ docs: '-f docs -t a -c' })
      expect(presets.optionsOf(['src', '+docs', '-t', 'b'])).toEqual({
        filepath: ['docs', 'src'],
        text: ['a', 'b'],
        cwd: '.',
      })
      // A word typed before any option is a glob, not a value of the preset
      expect(presets.optionsOf(['src'])).toEqual({ filepath: ['src'] })
    })

    it('should let what is typed win over what a preset says, before its name and after it', () => {
      const presets = presetsOf({ full: '-A -c y', short: '--no-absolute' })
      for (const words of [
        ['+full', '--no-absolute', '-c', 'x'],
        ['--no-absolute', '-c', 'x', '+full'],
      ]) {
        expect(presets.optionsOf(words), words.join(' ')).toEqual({ absolute: false, cwd: 'x' })
      }
      expect(presets.optionsOf(['-A', '+short'])).toEqual({ absolute: true })
    })

    it('should let the preset typed last win over the one before it', () => {
      const presets = presetsOf({ on: '-n', off: '--no-line-numbers' })
      expect(presets.optionsOf(['+on', '+off'])).toEqual({ lineNumbers: false })
      expect(presets.optionsOf(['+off', '+on'])).toEqual({ lineNumbers: true })
    })
  })

  describe(Presets.prototype.searchOptionsOf.name, () => {
    const presetsWith = (defaultText: string) => {
      return new Presets({ default: '-t mine', ts: '-e ts' }, searchOptions, defaultText)
    }

    it('should read the default preset first: what is typed and presets named win over it, lists add up', () => {
      const presets = presetsWith('-A -c y -e js')
      expect(presets.searchOptionsOf([])).toEqual({ absolute: true, cwd: 'y', ext: ['js'] })
      expect(presets.searchOptionsOf(['+ts', '--no-absolute', '-c', 'x'])).toEqual({
        absolute: false,
        cwd: 'x',
        ext: ['js', 'ts'],
      })
    })

    it('should take +default for the preset of that name, as any other', () => {
      expect(presetsWith('-e js').searchOptionsOf(['+default'])).toEqual({ ext: ['js'], text: ['mine'] })
    })

    it('should be of the words alone with an empty default preset, or one of whitespace', () => {
      for (const defaultText of ['', '  ']) {
        expect(presetsWith(defaultText).searchOptionsOf(['x']), defaultText).toEqual({ filepath: ['x'] })
      }
    })
  })

  describe('a preset that has what there is no longer', () => {
    it('should be refused, saying to remove it, also the default one and one that is named', () => {
      const relative = 'paths are relative to the current working directory, which is searched, by default.'
      for (const word of ['-R', '--relative']) {
        expect(() => {
          return presetsOf({ docs: `-t a ${word}` }).assertValid()
        }, word).toThrow(`The preset docs has ${word}, which is no option of a search nor the value of one.`)
        expect(() => {
          return presetsOf({ docs: word }).wordsOf(['+docs'])
        }, word).toThrow(`Remove it (bfind config edit): ${relative}`)
        expect(() => {
          return new Presets({}, searchOptions, word).assertValid()
        }, word).toThrow(`The defaultPreset has ${word}, which is no option of a search nor the value of one.`)
      }
      expect(() => {
        return presetsOf({ docs: '--no-relative' }).assertValid()
      }).toThrow('Remove it (bfind config edit): -A shows full paths, and -c searches another directory.')
    })
  })

  it('should throw for a preset with a control character, naming the preset and how a backslash is written', () => {
    // What JSON makes of \b and of \n written once
    for (const [character, written] of [
      ['\b', '"\\b"'],
      ['\n', '"\\n"'],
    ]) {
      expect(() => {
        return presetsOf({ docs: `-t a${character}b` }).assertValid()
      }).toThrow(
        `The preset docs cannot be read: it has the control character ${written}.\nA backslash in a JSON string is written twice`
      )
    }
  })

  it('should take a value that starts with a dash in the word of its option, as --text=--foo', () => {
    const presets = presetsOf({ docs: '--text=--foo -e=-x' })
    expect(() => {
      return presets.assertValid()
    }).not.toThrow()
    expect(presets.optionsOf(['+docs'])).toEqual({ text: ['--foo'], ext: ['-x'] })
  })

  it('should throw for a preset with a quote that nothing closes, naming the preset and the word', () => {
    expect(() => {
      return presetsOf({ docs: `-t 'a b` }).assertValid()
    }).toThrow(`The preset docs cannot be read: The quote that starts 'a is not closed.`)
  })

  it('should throw for a word written as an option that files does not have, also after an option that takes values', () => {
    for (const word of ['--nosuch', '-z', '--nosuch=1', '--relative=true']) {
      expect(() => {
        return presetsOf({ docs: `-t a ${word}` }).assertValid()
      }, word).toThrow(`The preset docs has ${word}, which is no option of a search nor the value of one.`)
    }
    expect(() => {
      return presetsOf({ docs: '-t --foo' }).assertValid()
    }).toThrow('A value that starts with a dash is written as in --text=-x.')
  })
})
