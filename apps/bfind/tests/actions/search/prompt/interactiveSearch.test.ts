import { CONFIG_FILEPATH } from '../../../../src/constants'
import type { SearchOptions } from '../../../../src/actions/search/SearchOptions'
import { EventEmitter } from 'node:events'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeAll } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { interactiveSearch } from '../../../../src/actions/search/prompt/interactiveSearch'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { promptOptionsOf } from '../../../../src/actions/search/promptOptionsOf'
import { searchCommand } from '../../../helpers/searchCommand'
import { readSearchHistory } from '../../../../src/actions/search/prompt/searchHistory'
import { saveIndex } from '../../../../src/actions/buildIndex/saveIndex'
import { saveToSearchHistory } from '../../../../src/actions/search/prompt/searchHistory'
import { stripVTControlCharacters } from 'node:util'
import { testIndexCommand } from '../../../helpers/testIndexCommand'
import { testRecipe } from '../../../helpers/testRecipe'
import { searchPresets } from '../../../helpers/searchPresets'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { emptyWhenFree } from '../../../helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('../../../helpers/useTempAppData')).useTempAppData()
})

/** The prompt as the search made it, in place of one on the terminal: the test is the user. */
type FakePrompt = {
  /** what the search made the prompt with */
  opts: {
    initialUserInput: string
    history: string[]
    secondConfirm?: { key: string; when: (values: string[]) => boolean }
    options(this: FakePrompt): { value: string; label: string }[]
    noMatches(): string | undefined
    validate(): string | undefined
    filter(): boolean
    maxItems: number
    footer(): string | undefined
  }
  userInput: string
  selectedValues: string[]
  confirmedWithSecond: boolean
  refresh: () => void
  /** ends the prompt with what the user selected, or with the cancel symbol */
  answer: (selected: string[] | symbol) => void
}

const ui = vi.hoisted(() => {
  return {
    prompts: [] as unknown[],
    /** what the prompt resolves to when the user cancels it */
    cancelled: Symbol('cancelled'),
    chooseActions: vi.fn(),
    runSearchActions: vi.fn(),
    handCommandToShell: vi.fn(),
    warn: vi.fn(),
    builds: [] as unknown[],
  }
})

vi.mock('@bemoje/prompt/AutocompleteMultiselectPrompt', () => {
  return {
    AutocompleteMultiselectPrompt: class {
      userInput: string
      selectedValues: string[] = []
      confirmedWithSecond = false
      refresh = vi.fn()
      answer!: (selected: unknown) => void
      constructor(readonly opts: { initialUserInput: string }) {
        this.userInput = opts.initialUserInput
        ui.prompts.push(this)
      }
      start() {
        return new Promise((resolve) => {
          this.answer = resolve
        })
      }
    },
  }
})
vi.mock('@bemoje/prompt/isCancel', () => {
  return {
    isCancel: (value: unknown) => {
      return value === ui.cancelled
    },
  }
})
vi.mock('../../../../src/actions/search/prompt/chooseActions', async (original) => {
  return {
    ...(await original<typeof import('../../../../src/actions/search/prompt/chooseActions')>()),
    chooseActions: ui.chooseActions,
  }
})
vi.mock('../../../../src/actions/search/runSearchActions', () => {
  return { runSearchActions: ui.runSearchActions }
})
vi.mock('../../../../src/shell/handCommandToShell', () => {
  return { handCommandToShell: ui.handCommandToShell }
})
vi.mock('@clack/prompts', async (original) => {
  const clack = await original<typeof import('@clack/prompts')>()
  return { ...clack, log: { ...clack.log, warn: ui.warn } }
})
// No process in a test: the index is there already, so none is started
vi.mock('../../../../src/indexStore/startBackgroundIndex', () => {
  return {
    startBackgroundIndex: () => {
      const build = new EventEmitter()
      ui.builds.push(build)
      return build
    },
  }
})

// No thread of bfind in a test: the search of the contents is served in this one
vi.mock('../../../../src/actions/search/content/startContentSearchThread', async () => {
  const { contentSearchInThisThread } = await import('../../../helpers/contentSearchInThisThread')
  return { startContentSearchThread: contentSearchInThisThread }
})

describe(interactiveSearch.name, () => {
  const root = makeTempDir('interactiveSearch', {
    'docs/guide.md': 'a guide of things',
    'docs/README.md': 'nothing here',
    'docs/notes.txt': 'notes',
    'src/index.ts': '',
    // Not in the index, but for the test that adds it: a regex that backtracks takes minutes in it
    'docs/slow.txt': `${'a'.repeat(40)}b`,
  })
  // As shown: relative to the current working directory
  const [GUIDE, README, NOTES] = ['guide.md', 'README.md', 'notes.txt'].map((name) => {
    return `docs/${name}`
  })
  const FSPATHS = [GUIDE, README, NOTES, 'src/index.ts'].map((fspath) => {
    return `${root}/${fspath}`
  })
  const cwdBefore = process.cwd()
  const columnsBefore = process.stdout.columns
  const colorsBefore = colors.enabled

  // The case is ignored on every OS: the test is not of it
  beforeAll(() => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaults: { 'bfind search': { caseInsensitive: true } } })
    searchCommand()
  })

  /** Opens the prompt of a search, with what is typed, and gives it with the search that goes on until it is answered. */
  function open(typed: string, { presets = {} }: { presets?: Record<string, string> } = {}) {
    const help = vi.fn((width: number, thisSearch?: string) => {
      return `the help, ${width} wide`
    })
    const cmd = searchCommand()
    const done = interactiveSearch(typed, {
      cmd,
      presets: searchPresets().ofLines(presets),
      options: promptOptionsOf(cmd),
      indexCommand: testIndexCommand(),
      reindexAfterMinutes: 10,
      help,
    })
    const prompt = ui.prompts.at(-1) as FakePrompt
    return {
      prompt,
      done,
      /** what the help is told that this search is */
      thisSearch: () => {
        prompt.opts.footer()
        return help.mock.lastCall?.[1]
      },
      options: () => {
        return prompt.opts.options.call(prompt)
      },
    }
  }

  /** The actions that are done with what is selected: the other options of the search come with them. */
  function actions(said: SearchOptions) {
    return expect.objectContaining(said)
  }

  /** What the actions are given of what was selected, with the places of the paths that were shown with one. */
  function selection(fspaths: unknown, commandLine: string[], places: [string, string][] = []) {
    return { fspaths, commandLine, places: new Map(places) }
  }

  beforeEach(async () => {
    await emptyWhenFree(appData)
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    // Not mocked: the contents are read by their relative paths
    process.chdir(root)
    ui.prompts = []
    ui.builds = []
    ui.chooseActions.mockReset()
    ui.runSearchActions.mockReset()
    ui.handCommandToShell.mockReset()
    ui.warn.mockReset()
    process.stdout.columns = 100
    colors.enabled = true
  })
  afterEach(() => {
    // A prompt that a test left open: its search stops looking for a newer index
    for (const prompt of ui.prompts as FakePrompt[]) {
      prompt.answer(ui.cancelled)
    }
    process.stdout.columns = columnsBefore
    colors.enabled = colorsBefore
    process.chdir(cwdBefore)
  })
  afterAll(() => {
    return removeWhenFree(root)
  })

  it('should open the prompt with what is given typed, and what was searched before as its history', () => {
    saveToSearchHistory('src index')
    const { prompt } = open('docs ')
    expect(prompt.opts.initialUserInput).toBe('docs ')
    expect(prompt.opts.history).toEqual(['src index'])
    expect(ui.builds).toHaveLength(0)
  })

  it('should be as high as the terminal leaves room for, and 80 wide where its size is not known', () => {
    const { rows } = process.stdout
    const maxItemsOf = (terminalRows: number | undefined) => {
      process.stdout.rows = terminalRows as number
      return open('').prompt.opts.maxItems
    }
    const shown = [40, 10, undefined].map(maxItemsOf)
    process.stdout.rows = rows
    expect(shown).toEqual([32, 5, 20])
    process.stdout.columns = undefined as never
    expect(open('?').prompt.opts.footer()).toBe('the help, 77 wide')
  })

  describe('the options', () => {
    it('should be the paths found for what is typed, with what the globs are written with in red', () => {
      const { options } = open('docs gui|read')
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([GUIDE, README])
      expect(options()[0].label).toBe(GUIDE.replace('docs', colors.red('docs')).replace('gui', colors.red('gui')))
    })

    it('should color what a glob with wildcards is written with, and nothing of what is ignored', () => {
      const { options } = open('docs/*.md !read -b !notes')
      expect(options()).toEqual([
        { value: GUIDE, label: GUIDE.replace('docs/', colors.red('docs/')).replace('.md', colors.red('.md')) },
      ])
    })

    it('should follow what is typed', () => {
      const { prompt, options } = open('docs')
      expect(options()).toHaveLength(3)
      prompt.userInput = 'docs notes'
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([NOTES])
    })

    it('should all be shown by the prompt, which filters none of them by what is typed', () => {
      expect(open('docs').prompt.opts.filter()).toBe(true)
    })

    it('should be searched anew in a newer index, for the same that is typed', async () => {
      const { prompt, options } = open('docs')
      expect(options()).toHaveLength(3)
      await saveIndex(testRecipe(), Date.now() + 1000, FSPATHS.slice(0, 1))
      await vi.waitFor(
        () => {
          expect(prompt.refresh).toHaveBeenCalled()
        },
        { timeout: 5000 }
      )
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([GUIDE])
    })

    it('should be shown absolute once -a is typed', () => {
      const { options } = open('docs gui -a')
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([`${root}/${GUIDE}`])
    })

    it('should say that nothing is indexed in the directory searched, naming -c', async () => {
      await saveIndex(testRecipe({ rootdirs: [`${root}/docs`] }), Date.now() + 1000, FSPATHS)
      const { prompt, options } = open('docs -c nowhere')
      expect(options()).toEqual([])
      expect(prompt.opts.noMatches()).toBe(
        `Nothing is indexed in ${root}/nowhere. Search another directory with -c <dir>, in the rootdirs of the index: ${root}/docs`
      )
    })

    it('should be none while too little is typed to search', () => {
      expect(open('d').options()).toEqual([])
      expect(open('').options()).toEqual([])
    })

    it('should keep what is selected at the top, in green, also when it is no longer found', () => {
      const { prompt, options } = open('docs')
      prompt.selectedValues = [NOTES]
      prompt.userInput = 'docs md'
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([NOTES, GUIDE, README])
      expect(options()[0].label).toBe(colors.green(NOTES))
    })

    it('should be at most as many as the line typed says, beside what is selected', () => {
      const { prompt, options } = open('docs --max-prompt-results 1')
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([GUIDE])
      prompt.selectedValues = [NOTES]
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([NOTES, GUIDE])
      prompt.userInput = 'docs'
      expect(options()).toHaveLength(3)
    })

    it('should search the content of files up to the size typed', async () => {
      const { prompt, options } = open('docs -t guide --content-search-max-size-mb 0')
      await vi.waitFor(() => {
        options()
        expect(prompt.opts.footer()).toBe('0 matches')
      })
      prompt.userInput = 'docs -t guide'
      await vi.waitFor(() => {
        expect(
          options().map((option) => {
            return option.value
          })
        ).toEqual([GUIDE])
      })
    })

    it('should say in place of the paths that a number is below zero', () => {
      const { prompt, options } = open('docs --max-prompt-results -3')
      expect(options()).toEqual([])
      expect(prompt.opts.noMatches()).toBe('--max-prompt-results takes no number below zero: Got `-3`.')
    })

    it('should be the files whose content has the terms of the content, as they are found', async () => {
      const { prompt, options } = open('docs -t guide')
      expect(options()).toEqual([])
      await vi.waitFor(() => {
        expect(prompt.refresh).toHaveBeenCalled()
        expect(
          options().map((option) => {
            return option.value
          })
        ).toEqual([GUIDE])
        expect(prompt.opts.footer()).toBe('1 match\n.md 1')
      })
    })
  })

  describe('with line numbers', () => {
    /** The labels of the options, as they read. */
    function labels(options: () => { label: string }[]): string[] {
      return options().map((option) => {
        return stripVTControlCharacters(option.label)
      })
    }

    /** The options, once the contents are searched. */
    async function searched(options: () => { value: string; label: string }[], count: number) {
      await vi.waitFor(() => {
        expect(options()).toHaveLength(count)
        expect(
          options().every((option) => {
            return option.label.endsWith(':1:3')
          })
        ).toBe(true)
      })
      return options()
    }

    it('should show each path with the place of its match, and keep the path as its value', async () => {
      const { options } = open('docs -t guide -n')
      expect(await searched(options, 1)).toEqual([
        { value: GUIDE, label: `${GUIDE.replace('docs', colors.red('docs'))}:1:3` },
      ])
    })

    it('should show the paths alone without the content searched, and once it is turned off', async () => {
      const { prompt, options } = open('docs -n')
      expect(
        options().map((option) => {
          return stripVTControlCharacters(option.label)
        })
      ).toEqual([GUIDE, README, NOTES])
      prompt.userInput = 'docs -t guide -n'
      await searched(options, 1)
      prompt.userInput = 'docs -t guide --no-line-numbers'
      await vi.waitFor(() => {
        expect(
          options().map((option) => {
            return stripVTControlCharacters(option.label)
          })
        ).toEqual([GUIDE])
      })
    })

    it('should keep the place of what is selected when the search no longer finds it', async () => {
      const { prompt, options } = open('docs -t guide -n')
      await searched(options, 1)
      prompt.selectedValues = [GUIDE]
      // Its second term is not in the guide
      prompt.userInput = 'docs -t guide here -n'
      await vi.waitFor(() => {
        expect(labels(options)).toEqual([`${GUIDE}:1:3`])
        expect(prompt.opts.footer()).toBe('0 matches')
      })
    })

    it('should drop the place of what is selected once another regex is placed', async () => {
      const { prompt, options } = open('docs -t guide -n')
      await searched(options, 1)
      prompt.selectedValues = [GUIDE]
      prompt.userInput = 'docs readme -t here -n'
      await vi.waitFor(() => {
        expect(labels(options)).toEqual([GUIDE, `${README}:1:9`])
      })
    })

    it('should give the actions the paths alone, and the places they were shown with', async () => {
      const { prompt, done, options } = open('docs -t guide -n --pipe')
      await searched(options, 1)
      prompt.answer([GUIDE])
      await done
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        actions({ pipe: true }),
        selection([GUIDE], ['--filepath', 'docs', '--text', 'guide', '--line-numbers', '--pipe'], [[GUIDE, '1:3']])
      )
    })
  })

  describe('while the search of the contents has not told of itself', () => {
    it('should keep what was found before, until it has', async () => {
      const { prompt, options } = open('docs -t guide')
      const values = () => {
        return options().map((option) => {
          return option.value
        })
      }
      // The guide is found before the last file is searched: the footer tells when it has ended
      await vi.waitFor(() => {
        expect(values()).toEqual([GUIDE])
        expect(prompt.opts.footer()).toBe('1 match\n.md 1')
      })
      prompt.userInput = 'docs -t nothing'
      expect(values()).toEqual([GUIDE])
      expect(prompt.opts.footer()).toBe('1 match\n.md 1')
      await vi.waitFor(() => {
        return expect(values()).toEqual([README])
      })
    })

    it('should show at once what is found without a search of the contents', async () => {
      const { prompt, options } = open('docs -t guide')
      await vi.waitFor(() => {
        return expect(options()).toHaveLength(1)
      })
      prompt.userInput = 'docs'
      expect(options()).toHaveLength(3)
    })
  })

  describe('the footer', () => {
    const footerOf = (typed: string) => {
      const { prompt, options } = open(typed)
      options()
      return prompt.opts.footer()
    }

    it('should say how many files match, and of which extensions, the most first', () => {
      expect(footerOf('docs')).toBe('3 matches\n.md 2  .txt 1')
      expect(footerOf('docs notes')).toBe('1 match\n.txt 1')
      expect(footerOf('docs zzz')).toBe('0 matches')
    })

    it('should say how many are shown when fewer are shown than match', () => {
      expect(footerOf('docs --max-prompt-results 2')).toBe('3 matches, the first 2 shown\n.md 2  .txt 1')
      expect(footerOf('docs --max-prompt-results 3')).toBe('3 matches\n.md 2  .txt 1')
    })

    it('should say how many files the search of the contents gave up, as a regex took too long', async () => {
      await saveIndex(testRecipe(), Date.now() + 1000, [...FSPATHS, `${root}/docs/slow.txt`])
      const { prompt, options } = open('docs -t (a+)+$|^nothing')
      await vi.waitFor(() => {
        options()
        expect(prompt.opts.footer()).toBe('1 match, 1 file skipped: a regex took too long in it\n.md 1')
      })
    })

    it('should say nothing while too little is typed to search', () => {
      expect(footerOf('d')).toBeUndefined()
    })
  })

  describe('a ? typed last, as a word of its own', () => {
    it('should show the help of the options in place of the paths, as wide as fits beside the bar', () => {
      const { prompt, options } = open('docs ?')
      expect(options()).toEqual([])
      expect(prompt.opts.footer()).toBe('the help, 97 wide')
      expect(prompt.opts.noMatches()).toBeUndefined()
    })

    it('should tell the help the line of what is typed with long flags, with the presets read in', () => {
      const presets = { ts: '-e ts tsx -n', docs: '-p ts -f docs' }
      const { thisSearch } = open('foo -p docs ?', { presets })
      expect(thisSearch()).toBe('--filepath foo docs --ext .ts .tsx --line-numbers')
    })

    it('should tell it the line of what is typed now', () => {
      const { prompt, thisSearch } = open('docs ?')
      expect(thisSearch()).toBe('--filepath docs')
      prompt.userInput = `docs -t 'a  gu' -t=-x --cwd . ?`
      expect(thisSearch()).toBe(`--filepath docs --cwd --text 'a  gu' --text=-x`)
    })

    it('should leave out of the line a flag that is turned off, also one that a preset turns on', () => {
      const presets = { ts: '-e md ts --pipe -n' }
      const typed = '-p ts --no-line-numbers -t a --no-absolute --no-pipe ?'
      expect(open(typed, { presets }).thisSearch()).toBe('--ext .md .ts --text a')
    })

    it('should tell it no line for a name typed in camel case, and say which is meant', () => {
      const { prompt, options, thisSearch } = open('--no-lineNumbers ?')
      expect(thisSearch()).toBeUndefined()
      prompt.userInput = '--no-lineNumbers'
      options()
      expect(prompt.opts.noMatches()).toBe('Unknown option --no-lineNumbers. Did you mean --no-line-numbers?')
    })

    it('should show each extension with its dot, and once', () => {
      const presets = { ts: '-e ts' }
      expect(open(`-p ts -e '!json' .md ts ?`, { presets }).thisSearch()).toBe(`--ext .ts !.json .md`)
    })

    it('should tell it an empty line when nothing is given', () => {
      expect(open('?').thisSearch()).toBe('')
      expect(open('-n --no-line-numbers ?').thisSearch()).toBe('')
    })

    it('should tell it no line for what cannot be read', () => {
      expect(open('docs --clip x ?').thisSearch()).toBeUndefined()
      expect(open('docs -p nosuch ?').thisSearch()).toBeUndefined()
      expect(open(`docs -f 'guide ?`).thisSearch()).toBeUndefined()
    })

    it('should not be asked for by a ? in a word', () => {
      const { prompt, options } = open('docs?')
      options()
      expect(prompt.opts.footer()).toBe('0 matches')
      expect(prompt.opts.noMatches()).toBe('No matches')
    })
  })

  describe('a regex that is none', () => {
    it('should say what is wrong with it in place of the paths', () => {
      const { prompt, options } = open('docs -t a(')
      expect(options()).toEqual([])
      expect(prompt.opts.noMatches()).toBe('SyntaxError: Invalid regular expression: /a(/m: Unterminated group')
    })
  })

  describe('when the prompt ends', () => {
    it('should do nothing when it is cancelled: no action, and nothing in the history', async () => {
      const { prompt, done } = open('docs ')
      prompt.answer(ui.cancelled)
      await done
      expect(ui.runSearchActions).not.toHaveBeenCalled()
      expect(ui.chooseActions).not.toHaveBeenCalled()
      expect(ui.handCommandToShell).not.toHaveBeenCalled()
      expect(readSearchHistory()).toEqual([])
    })

    it('should do what the options say with what is selected, and save what was typed, without the ?', async () => {
      const { prompt, done } = open('docs ')
      prompt.userInput = 'docs guide --pipe ?'
      prompt.answer([GUIDE])
      await done
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        actions({ pipe: true }),
        selection([GUIDE], ['--filepath', 'docs', 'guide', '--pipe'])
      )
      expect(ui.chooseActions).not.toHaveBeenCalled()
      expect(readSearchHistory()).toEqual(['docs guide --pipe'])
    })

    describe('the shell', () => {
      /** What the shell is handed when one is typed in the prompt that started with the other. */
      const handedFor = async (startedWith: string, typed: string) => {
        ui.handCommandToShell.mockReset()
        const { prompt, done } = open(startedWith)
        prompt.userInput = typed
        prompt.answer([GUIDE])
        await done
        return ui.handCommandToShell.mock.calls.map(([words]) => {
          return words
        })
      }

      it('should be handed the command line of what was typed, also when nothing is typed any more', async () => {
        expect(await handedFor('', "docs 'a b' ?")).toEqual([['--filepath', 'docs', 'a b']])
        expect(await handedFor('docs ', '')).toEqual([[]])
      })

      it('should be handed long flags for short ones, while the history of the prompt keeps what was typed', async () => {
        const typed = `docs -e md -n -t 'a b' -c`
        expect(await handedFor('', typed)).toEqual([
          ['--filepath', 'docs', '--ext', '.md', '--line-numbers', '--text', 'a b', '--cwd'],
        ])
        expect(readSearchHistory()).toEqual([typed])
      })

      it('should be handed nothing for what the prompt started with, which it has already', async () => {
        expect(await handedFor('--filepath docs guide ', ' docs  "guide" ?')).toEqual([])
        expect(await handedFor('', '')).toEqual([])
        expect(await handedFor('-e md ', '--ext md')).toEqual([])
      })

      it('should be handed what was typed over a line that could not be read', async () => {
        expect(await handedFor("'docs", 'docs')).toEqual([['--filepath', 'docs']])
        expect(await handedFor('--clip x', 'docs')).toEqual([['--filepath', 'docs']])
      })
    })

    it('should ask what to do when the options say nothing', async () => {
      const { prompt, done } = open('docs')
      ui.chooseActions.mockResolvedValueOnce({ pipe: true })
      prompt.answer([GUIDE, README])
      await done
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(2, actions({ filepath: ['docs'] }))
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        { pipe: true },
        selection([GUIDE, README], ['--filepath', 'docs'])
      )
      expect(ui.warn).not.toHaveBeenCalled()
    })

    it('should ask when pipe is turned off and nothing else is said', async () => {
      const { prompt, done } = open('docs --pipe --no-pipe')
      ui.chooseActions.mockResolvedValueOnce(undefined)
      prompt.answer([GUIDE])
      await done
      expect(ui.chooseActions).toHaveBeenCalledOnce()
    })

    it('should do nothing when the user cancels what it asks, but keep the search in the history', async () => {
      const { prompt, done } = open('docs')
      ui.chooseActions.mockResolvedValueOnce(undefined)
      prompt.answer([GUIDE])
      await done
      expect(ui.runSearchActions).not.toHaveBeenCalled()
      expect(readSearchHistory()).toEqual(['docs'])
    })

    it('should say why and ask when the actions cannot be done with so many files', async () => {
      const { prompt, done } = open('docs --open')
      ui.chooseActions.mockResolvedValueOnce({ pipe: true })
      prompt.answer([GUIDE, README, NOTES, 'src/index.ts'])
      await done
      expect(ui.warn).toHaveBeenCalledExactlyOnceWith(
        'The actions cannot be done: Open each with the app of the OS for its type: at most 3 files.'
      )
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(4, actions({ open: '' }))
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        { pipe: true },
        selection(expect.any(Array), ['--filepath', 'docs', '--open'])
      )
    })

    it('should do the actions of the options typed and of a preset, without asking', async () => {
      const { prompt, done } = open('docs', { presets: { clip: '--clip paths' } })
      prompt.userInput = 'docs -p clip --open code'
      prompt.answer([GUIDE])
      await done
      expect(ui.chooseActions).not.toHaveBeenCalled()
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        actions({ open: 'code', clip: 'paths' }),
        selection([GUIDE], ['--filepath', 'docs', '--presets', 'clip', '--open', 'code'])
      )
    })

    it('should ask when it is confirmed with the key that chooses what to do, with the actions chosen', async () => {
      const { prompt, done } = open('docs --pipe')
      ui.chooseActions.mockResolvedValueOnce({ clip: 'paths' })
      prompt.confirmedWithSecond = true
      prompt.answer([GUIDE])
      await done
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(1, actions({ pipe: true }))
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        { clip: 'paths' },
        selection([GUIDE], ['--filepath', 'docs', '--pipe'])
      )
    })
  })

  describe('the key that chooses what to do', () => {
    it('should be ctrl+o, once something would be confirmed', () => {
      const { secondConfirm } = open('docs').prompt.opts
      expect(secondConfirm?.key).toBe('o')
      expect([secondConfirm?.when([]), secondConfirm?.when([GUIDE])]).toEqual([false, true])
    })
  })

  describe('the presets', () => {
    const presets = { notes: '-f notes' }

    it('should be read where they are named, as the command line reads them', () => {
      const { options } = open('-p notes', { presets })
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([NOTES])
    })

    it('should say in place of the paths that a name is no preset, and not take enter then', () => {
      const { prompt, options } = open('docs -p nosuch', { presets })
      expect(options()).toEqual([])
      expect(prompt.opts.noMatches()).toContain('nosuch')
      expect(prompt.opts.validate()).toContain('nosuch')
    })

    it('should say the same of an option that is wrong', () => {
      const { prompt, options } = open('docs --presets')
      expect(options()).toEqual([])
      expect(prompt.opts.noMatches()).toBe('Option --presets requires a value')
    })

    it('should build the index anew once for one that is named and says that it is too old', () => {
      const aged = { fresh: '--reindex-after-minutes 0', old: '--reindex-after-minutes 60' }
      const { prompt, options } = open('docs', { presets: aged })
      for (const line of ['docs -p old', 'docs', 'docs -p fresh', 'docs/ -p fresh']) {
        prompt.userInput = line
        options()
        expect(ui.builds, line).toHaveLength(line.endsWith('fresh') ? 1 : 0)
      }
    })

    it('should leave to the start what one that it starts with says of the index', () => {
      const { options } = open('docs -p fresh', { presets: { fresh: '--reindex-after-minutes 0' } })
      options()
      expect(ui.builds).toHaveLength(0)
    })

    it('should be history without the line that has a word that is gone', () => {
      saveToSearchHistory('+notes')
      saveToSearchHistory('docs -A')
      saveToSearchHistory('docs')
      expect(open('', { presets }).prompt.opts.history).toEqual(['docs'])
    })
  })

  it('should show the problem of a quote that nothing closes in place of the paths', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    const { prompt } = open(`docs -f 'guide`)
    expect(prompt.opts.options.call(prompt)).toEqual([])
    expect(prompt.opts.noMatches()).toBe(`The quote that starts 'guide is not closed.`)
    prompt.userInput = `docs -f 'guide'`
    expect(
      prompt.opts.options.call(prompt).map(({ value }) => {
        return value
      })
    ).toEqual([GUIDE])
  })

  it('should drop the problem of a quote once it is closed, before the contents are searched', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    const { prompt } = open(`docs -t 'a gu`)
    prompt.opts.options.call(prompt)
    prompt.userInput = `docs -t 'a gu'`
    prompt.opts.options.call(prompt)
    expect(prompt.opts.noMatches()).toBe('No matches')
  })

  it('should drop the problem of a regex once it is one, before the contents are searched', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    const { prompt } = open('docs -t a(')
    prompt.opts.options.call(prompt)
    expect(prompt.opts.noMatches()).toContain('Invalid regular expression')
    prompt.userInput = 'docs -t a(b)'
    prompt.opts.options.call(prompt)
    expect(prompt.opts.noMatches()).toBe('No matches')
  })

  it('should not take enter while a quote is not closed', () => {
    const { prompt } = open(`docs -t "a`)
    expect(prompt.opts.validate()).toBe(`The quote that starts "a is not closed.`)
    prompt.userInput = `docs -t "a b" ?`
    expect(prompt.opts.validate()).toBeUndefined()
  })
})
