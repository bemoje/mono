import type { Config } from '../../../../src/config'
import { EventEmitter } from 'node:events'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { interactiveSearch } from '../../../../src/actions/search/prompt/interactiveSearch'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { parseSearchInput } from '../../../../src/actions/search/prompt/parseSearchInput'
import { readSearchHistory } from '../../../../src/actions/search/prompt/searchHistory'
import { saveIndex } from '../../../../src/actions/buildIndex/saveIndex'
import { saveToSearchHistory } from '../../../../src/actions/search/prompt/searchHistory'
import { searchOptions } from '../../../helpers/searchCommand'
import { stripVTControlCharacters } from 'node:util'
import { testConfig } from '../../../helpers/testConfig'
import { vi } from 'vitest'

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
vi.mock('../../../../src/actions/search/prompt/runSearchActions', () => {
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

  /** Opens the prompt of a search, with what is typed, and gives it with the search that goes on until it is answered. */
  function open(typed: string, settings: Partial<Config> = {}) {
    const config = testConfig({ defaultActions: ['print'], ...settings })
    const done = interactiveSearch(config, typed, {
      parse: (words) => {
        return parseSearchInput(searchOptions, words)
      },
      help: (width) => {
        return `the help, ${width} wide`
      },
      // The words of the command line, as the search gives them: here, those typed after the name of the command
      commandLine: (words) => {
        return ['search', ...words]
      },
    })
    const prompt = ui.prompts.at(-1) as FakePrompt
    return {
      prompt,
      done,
      options: () => {
        return prompt.opts.options.call(prompt)
      },
    }
  }

  /** What the actions are given of what was selected, with the places of the paths that were shown with one. */
  function selection(fspaths: unknown, commandLine: string[], places: [string, string][] = []) {
    return { fspaths, commandLine, places: new Map(places) }
  }

  beforeEach(async () => {
    fs.emptyDirSync(appData)
    await saveIndex(testConfig(), Date.now(), FSPATHS)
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
    return fs.removeSync(root)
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
      await saveIndex(testConfig(), Date.now() + 1000, FSPATHS.slice(0, 1))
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

    it('should be shown absolute once -A is typed', () => {
      const { options } = open('docs gui -A')
      expect(
        options().map((option) => {
          return option.value
        })
      ).toEqual([`${root}/${GUIDE}`])
    })

    it('should say that nothing is indexed in the directory searched, naming -c', () => {
      const { prompt, options } = open('docs -c nowhere', { rootdirs: [`${root}/docs`] })
      expect(options()).toEqual([])
      expect(prompt.opts.noMatches()).toBe(
        `Nothing is indexed in ${root}/nowhere. Search another directory with -c <dir>, in rootdirs of the config: ${root}/docs`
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

    it('should be at most as many as the config says, beside what is selected', () => {
      const { prompt, options } = open('docs', { maxResults: 1 })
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
      const { prompt, done, options } = open('docs -t guide -n')
      await searched(options, 1)
      prompt.answer([GUIDE])
      await done
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['print'],
        selection([GUIDE], ['search', 'docs', '-t', 'guide', '-n'], [[GUIDE, '1:3']])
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
      await vi.waitFor(() => {
        return expect(values()).toEqual([GUIDE])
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
    const footerOf = (typed: string, settings: Partial<Config> = {}) => {
      const { prompt, options } = open(typed, settings)
      options()
      return prompt.opts.footer()
    }

    it('should say how many files match, and of which extensions, the most first', () => {
      expect(footerOf('docs')).toBe('3 matches\n.md 2  .txt 1')
      expect(footerOf('docs notes')).toBe('1 match\n.txt 1')
      expect(footerOf('docs zzz')).toBe('0 matches')
    })

    it('should say how many are shown when the config shows fewer', () => {
      expect(footerOf('docs', { maxResults: 2 })).toBe('3 matches, the first 2 shown\n.md 2  .txt 1')
      expect(footerOf('docs', { maxResults: 3 })).toBe('3 matches\n.md 2  .txt 1')
    })

    it('should say how many files the search of the contents gave up, as a regex took too long', async () => {
      await saveIndex(testConfig(), Date.now() + 1000, [...FSPATHS, `${root}/docs/slow.txt`])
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

    it('should do the default actions with what is selected, and save what was typed, without the ?', async () => {
      const { prompt, done } = open('docs ')
      prompt.userInput = 'docs guide ?'
      prompt.answer([GUIDE])
      await done
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['print'],
        selection([GUIDE], ['search', 'docs', 'guide'])
      )
      expect(ui.chooseActions).not.toHaveBeenCalled()
      expect(readSearchHistory()).toEqual(['docs guide'])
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
        expect(await handedFor('', "docs 'a b' ?")).toEqual([['search', 'docs', 'a b']])
        expect(await handedFor('docs ', '')).toEqual([['search']])
      })

      it('should be handed nothing for what the prompt started with, which it has already', async () => {
        expect(await handedFor('docs guide ', ' docs  "guide" ?')).toEqual([])
        expect(await handedFor('', '')).toEqual([])
      })

      it('should be handed what was typed over a quote that was not closed', async () => {
        expect(await handedFor("'docs", 'docs')).toEqual([['search', 'docs']])
      })
    })

    it('should ask what to do when the default actions say so, with the others chosen already', async () => {
      const { prompt, done } = open('docs', { defaultActions: ['ask', 'copyPaths'] })
      ui.chooseActions.mockResolvedValueOnce(['print'])
      prompt.answer([GUIDE, README])
      await done
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(2, ['copyPaths'])
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['print'],
        selection([GUIDE, README], ['search', 'docs'])
      )
      expect(ui.warn).not.toHaveBeenCalled()
    })

    it('should do nothing when the user cancels what it asks, but keep the search in the history', async () => {
      const { prompt, done } = open('docs', { defaultActions: ['ask'] })
      ui.chooseActions.mockResolvedValueOnce(undefined)
      prompt.answer([GUIDE])
      await done
      expect(ui.runSearchActions).not.toHaveBeenCalled()
      expect(readSearchHistory()).toEqual(['docs'])
    })

    it('should say why and ask when the default actions cannot be done with so many files', async () => {
      const { prompt, done } = open('docs', { defaultActions: ['openWithDefaultApp'] })
      ui.chooseActions.mockResolvedValueOnce(['print'])
      prompt.answer([GUIDE, README, NOTES, 'src/index.ts'])
      await done
      expect(ui.warn).toHaveBeenCalledExactlyOnceWith(
        'The actions cannot be done: Open each with the default app of its type: at most 3 files.'
      )
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(4, ['openWithDefaultApp'])
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['print'],
        selection(expect.any(Array), ['search', 'docs'])
      )
    })

    it('should do the actions of -a, in place of the default ones, without asking', async () => {
      const { prompt, done } = open('docs', { defaultActions: ['ask', 'print'] })
      prompt.userInput = 'docs -a copyPaths openInEditor'
      prompt.answer([GUIDE])
      await done
      expect(ui.chooseActions).not.toHaveBeenCalled()
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['copyPaths', 'openInEditor'],
        selection([GUIDE], ['search', 'docs', '-a', 'copyPaths', 'openInEditor'])
      )
    })

    it('should say which of -a are no actions, and ask with the others chosen already', async () => {
      const { prompt, done } = open('docs -a print nosuch src', { defaultActions: ['copyPaths'] })
      ui.chooseActions.mockResolvedValueOnce(['print'])
      prompt.answer([GUIDE])
      await done
      expect(ui.warn).toHaveBeenCalledExactlyOnceWith(
        'Not an action: nosuch, src. The actions are copyPaths, copyCommand, savePreset, print, openInEditor, openWithDefaultApp.'
      )
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(1, ['print'])
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['print'],
        selection([GUIDE], ['search', 'docs', '-a', 'print', 'nosuch', 'src'])
      )
    })

    it('should say why and ask when the actions of -a cannot be done with so many files', async () => {
      const { prompt, done } = open('docs -a openWithDefaultApp')
      ui.chooseActions.mockResolvedValueOnce(['print'])
      prompt.answer([GUIDE, README, NOTES, 'src/index.ts'])
      await done
      expect(ui.warn).toHaveBeenCalledExactlyOnceWith(
        'The actions cannot be done: Open each with the default app of its type: at most 3 files.'
      )
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(4, ['openWithDefaultApp'])
    })

    it('should ask when it is confirmed with the key that chooses what to do', async () => {
      const { prompt, done } = open('docs')
      ui.chooseActions.mockResolvedValueOnce(['copyPaths'])
      prompt.confirmedWithSecond = true
      prompt.answer([GUIDE])
      await done
      expect(ui.chooseActions).toHaveBeenCalledExactlyOnceWith(1, ['print'])
      expect(ui.runSearchActions).toHaveBeenCalledExactlyOnceWith(
        ['copyPaths'],
        selection([GUIDE], ['search', 'docs'])
      )
    })
  })

  describe('the key that chooses what to do', () => {
    it('should be ctrl+o, once something would be confirmed, when enter does not ask already', () => {
      const { secondConfirm } = open('docs').prompt.opts
      expect(secondConfirm?.key).toBe('o')
      expect([secondConfirm?.when([]), secondConfirm?.when([GUIDE])]).toEqual([false, true])
    })

    it('should not be there when enter asks', () => {
      expect(open('docs', { defaultActions: ['ask', 'print'] }).prompt.opts.secondConfirm).toBeUndefined()
    })
  })

  it('should show the problem of a quote that nothing closes in place of the paths', async () => {
    await saveIndex(testConfig(), Date.now(), FSPATHS)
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
    await saveIndex(testConfig(), Date.now(), FSPATHS)
    const { prompt } = open(`docs -t 'a gu`)
    prompt.opts.options.call(prompt)
    prompt.userInput = `docs -t 'a gu'`
    prompt.opts.options.call(prompt)
    expect(prompt.opts.noMatches()).toBe('No matches')
  })

  it('should drop the problem of a regex once it is one, before the contents are searched', async () => {
    await saveIndex(testConfig(), Date.now(), FSPATHS)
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
