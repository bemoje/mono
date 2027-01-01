import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { maxFilesToOpen } from '../../../src/actions/search/openFiles'
import { openFiles } from '../../../src/actions/search/openFiles'
import { openProblem } from '../../../src/actions/search/openFiles'
import { openingLabel } from '../../../src/actions/search/openFiles'
import { vi } from 'vitest'

const opened = vi.hoisted(() => {
  return { withCommand: vi.fn(), withApp: vi.fn() }
})

// No program and no app in a test: what each would be given is looked at
vi.mock('../../../src/actions/search/openWithCommand', () => {
  return { openWithCommand: opened.withCommand }
})
vi.mock('../../../src/actions/search/openWithDefaultApp', () => {
  return { openWithDefaultApp: opened.withApp }
})

describe(maxFilesToOpen.name, () => {
  it('should be fewer for the app of the OS than for a launch command', () => {
    expect([maxFilesToOpen(''), maxFilesToOpen('  '), maxFilesToOpen('code')]).toEqual([3, 3, 25])
  })
})

describe(openingLabel.name, () => {
  it('should name the launch command, or the app of the OS', () => {
    expect(openingLabel('code  -n')).toBe('Open each with code -n')
    expect(openingLabel('')).toBe('Open each with the app of the OS for its type')
  })
})

describe(openProblem.name, () => {
  it('should be none where nothing is opened, or not too many files', () => {
    expect(openProblem({}, 100)).toBeUndefined()
    expect(openProblem({ open: '' }, 3)).toBeUndefined()
    expect(openProblem({ open: 'code' }, 25)).toBeUndefined()
  })

  it('should say that more files are not opened', () => {
    expect(openProblem({ open: '' }, 4)).toBe('Open each with the app of the OS for its type: at most 3 files.')
    expect(openProblem({ open: 'code' }, 26)).toBe('Open each with code: at most 25 files.')
  })
})

describe(openFiles.name, () => {
  beforeEach(() => {
    opened.withCommand.mockReset()
    opened.withApp.mockReset()
  })

  const places = new Map([['a.ts', '1:2']])

  it('should start the words of the launch command', () => {
    openFiles(' code  -n ', ['a.ts'], places)
    expect(opened.withCommand).toHaveBeenCalledExactlyOnceWith(['code', '-n'], ['a.ts'], places)
    expect(opened.withApp).not.toHaveBeenCalled()
  })

  it('should open with the app of the OS without a launch command', () => {
    openFiles('', ['a.ts'], places)
    openFiles('  ', ['b.ts'], places)
    expect(opened.withApp.mock.calls).toEqual([[['a.ts']], [['b.ts']]])
    expect(opened.withCommand).not.toHaveBeenCalled()
  })
})
