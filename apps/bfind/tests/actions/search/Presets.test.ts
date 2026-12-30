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
        return presetsOf({ ts: '-e ts tsx', src: '-R -c -t ^a\\sb', none: '' }).assertValid()
      }).not.toThrow()
    })

    it('should throw for a word that is no option of a search nor the value of one, as the name of a preset', () => {
      expect(() => {
        return presetsOf({ ts: '-e ts', src: 'ts -f src' }).assertValid()
      }).toThrow('The preset src has ts, which is no option of a search nor the value of one.')
      expect(() => {
        return presetsOf({ docs: '-R docs' }).assertValid()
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

  it.todo('should throw for a preset with a control character, naming the preset and how a backslash is written')
  it.todo('should take a value that starts with a dash in the word of its option, as --text=--foo')
  it.todo('should throw for a preset with a quote that nothing closes, naming the preset and the word')
  it.todo(
    'should throw for a word written as an option that files does not have, also after an option that takes values'
  )
})
