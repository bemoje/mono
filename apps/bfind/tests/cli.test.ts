import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

// The command line reads the presets of the config as it is imported
await vi.hoisted(async () => {
  const appData = await (await import('./helpers/useTempAppData')).useTempAppData()
  const fs = await import('node:fs')
  fs.mkdirSync(appData, { recursive: true })
  fs.writeFileSync(
    `${appData}/config.json`,
    JSON.stringify({ presets: { ts: '-e ts', noTests: '-b !*.test.*', mono: '-f mono' } })
  )
})

/** No prompt in a test. */
const interactiveSearch = vi.hoisted(() => {
  return vi.fn()
})

vi.mock('../src/actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch }
})

const { cli } = await import('../src/cli')

describe('bfind files', () => {
  it('should show a help in the prompt whose every line fits in 80 columns', async () => {
    await cli.parseArgv(['f']).execute()
    const { help } = interactiveSearch.mock.calls[0][2]
    // beside the bar of the prompt, which takes 3
    const lines = colors.stripColor(help(77)).split('\n')
    expect(lines).toEqual([
      '  [presets...]               +ts +noTests +mono',
      '  -f, --filepath [globs...]  Path globs. !glob excludes.',
      '  -b, --basename [globs...]  File name globs. !glob excludes.',
      '  -e, --ext [exts...]        Extensions. !ext excludes.',
      '  -c, --cwd [dir]            Search only this directory.',
      '  -R, --relative             Relative paths; search only the cwd.',
      '  -t, --text [regexes...]    Content regexes. !regex excludes.',
      '  -a, --action [actions...]  Actions to run, skipping the pick. (choices:',
      '                             copyPaths, copyCommand, savePreset, print,',
      '                             openInEditor, ...)',
    ])
    expect(help(77)).toContain('\u001B[22;35m+noTests\u001B[39m')
  })

  it('should show the description of the presets when there are none', async () => {
    fs.outputJsonSync((await import('../src/constants')).CONFIG_FILEPATH, {})
    vi.resetModules()
    const { cli } = await import('../src/cli')
    interactiveSearch.mockClear()
    await cli.parseArgv(['f']).execute()
    const [presetsLine] = interactiveSearch.mock.calls[0][2].help(77).split('\n')
    expect(presetsLine).toBe('  [presets...]               Saved options, as +<name>.')
  })
})
