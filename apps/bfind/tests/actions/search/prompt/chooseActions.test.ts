import type { SearchAction } from '../../../../src/actions/search/prompt/SearchAction'
import { actionsProblem } from '../../../../src/actions/search/prompt/chooseActions'
import { beforeEach } from 'vitest'
import { chooseActions } from '../../../../src/actions/search/prompt/chooseActions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const clack = vi.hoisted(() => {
  return { cancelled: Symbol('cancel'), multiselect: vi.fn(), warn: vi.fn() }
})

// No prompt in a test: what the user chooses is given
vi.mock('@clack/prompts', () => {
  return {
    multiselect: clack.multiselect,
    isCancel: (value: unknown) => {
      return value === clack.cancelled
    },
    log: { warn: clack.warn },
  }
})

describe(actionsProblem.name, () => {
  it('should have no problem with no action, or with one of each kind', () => {
    expect(actionsProblem([], 1)).toBeUndefined()
    expect(actionsProblem(['print', 'copyPaths', 'openInEditor'], 25)).toBeUndefined()
  })

  it('should say that two actions of the clipboard cannot be done together', () => {
    expect(actionsProblem(['copyPaths', 'copyCommand'], 1)).toBe('Choose one action of the clipboard at most.')
  })

  it('should say that two actions that open cannot be done together, before that one opens too many', () => {
    const problem = 'Choose one action of the ones that open at most.'
    expect(actionsProblem(['openInEditor', 'openWithDefaultApp'], 1)).toBe(problem)
    expect(actionsProblem(['openInEditor', 'openWithDefaultApp'], 26)).toBe(problem)
  })

  it('should say which action opens more files than it may', () => {
    expect(actionsProblem(['openInEditor'], 25)).toBeUndefined()
    expect(actionsProblem(['openInEditor'], 26)).toBe('Open in the text editor: at most 25 files.')
    expect(actionsProblem(['openWithDefaultApp'], 3)).toBeUndefined()
    expect(actionsProblem(['print', 'openWithDefaultApp'], 4)).toBe(
      'Open each with the default app of its type: at most 3 files.'
    )
  })
})

describe(chooseActions.name, () => {
  beforeEach(() => {
    clack.multiselect.mockReset()
    clack.warn.mockReset()
  })

  /** What the prompt was asked the `nth` time. */
  const asked = (nth = 0) => {
    return clack.multiselect.mock.calls[nth][0]
  }

  it('should give what the user chooses', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    expect(await chooseActions(2)).toEqual(['print'])
    expect(asked().message).toBe('What to do with 2 files?')
    expect(asked().initialValues).toEqual([])
  })

  it('should ask about one file as one', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    await chooseActions(1)
    expect(asked().message).toBe('What to do with 1 file?')
  })

  it('should give nothing when the user cancels', async () => {
    clack.multiselect.mockResolvedValueOnce(clack.cancelled)
    expect(await chooseActions(2, ['print'])).toBeUndefined()
  })

  it('should disable an action that opens more files than it may, and not have it chosen already', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    const preselected: SearchAction[] = ['openWithDefaultApp', 'openInEditor', 'print']
    await chooseActions(4, preselected)
    const disabled = asked()
      .options.filter((option: { disabled: boolean }) => {
        return option.disabled
      })
      .map((option: { value: string }) => {
        return option.value
      })
    expect(disabled).toEqual(['openWithDefaultApp'])
    expect(asked().initialValues).toEqual(['openInEditor', 'print'])
  })

  it('should say how many files an action can be done with at most', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    await chooseActions(1)
    const hints = Object.fromEntries(
      asked().options.map((option: { value: string; hint?: string }) => {
        return [option.value, option.hint]
      })
    )
    expect(hints).toEqual({
      copyPaths: undefined,
      copyCommand: undefined,
      print: undefined,
      openInEditor: 'at most 25 files',
      openWithDefaultApp: 'at most 3 files',
    })
  })

  it('should ask again, with what was chosen, until the actions can be done together', async () => {
    clack.multiselect.mockResolvedValueOnce(['copyPaths', 'copyCommand']).mockResolvedValueOnce(['copyPaths'])
    expect(await chooseActions(2)).toEqual(['copyPaths'])
    expect(clack.warn).toHaveBeenCalledExactlyOnceWith('Choose one action of the clipboard at most.')
    expect(asked(1).initialValues).toEqual(['copyPaths', 'copyCommand'])
  })
})
