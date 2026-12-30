import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { executeScripts } from '../../src/internal/executeScripts'
import fs from 'fs-extra'
import { main } from '../../src/internal/main'

vi.mock('@bemoje/prompt/AutocompleteMultiselectPrompt', () => {
  return {
    AutocompleteMultiselectPrompt: class {
      on() {}
      async start() {
        return ['dev']
      }
    },
  }
})
vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readFileSync: vi.fn() } }
})
vi.mock('../../src/internal/executeScripts', () => {
  return { executeScripts: vi.fn() }
})
vi.mock('../../src/util/clearTerminal', () => {
  return { clearTerminal: vi.fn() }
})

describe(main.name, () => {
  const argv = process.argv

  afterEach(() => {
    process.argv = argv
  })

  it('should keep empty and blank arguments, and pass the package manager on', async () => {
    process.argv = ['node', 'pkg-runner', '', '  ']
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(fs.readFileSync).mockReturnValue('{"packageManager":"yarn@1.22.22"}')

    await main()

    expect(process.argv.slice(2)).toEqual(['', '  '])
    expect(executeScripts).toHaveBeenCalledWith(['dev'], 'yarn-classic')
  })
})
