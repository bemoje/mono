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

describe(chooseActions.name, () => {
  beforeEach(() => {
    clack.multiselect.mockReset()
    clack.warn.mockReset()
  })

  /** What the prompt was asked the `nth` time. */
  const asked = (nth = 0) => {
    return clack.multiselect.mock.calls[nth][0]
  }

  /** What the prompt was asked of each choice. */
  const offered = (property: 'value' | 'label' | 'disabled' | 'hint') => {
    return asked().options.map((option: Record<string, unknown>) => {
      return option[property]
    })
  }

  it('should offer to open with the app of the OS, to print, and to copy the paths or the command', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    await chooseActions(2)
    expect(asked().message).toBe('What to do with 2 files?')
    expect(asked().initialValues).toEqual([])
    expect(offered('value')).toEqual(['open', 'print', 'copyPaths', 'copyCommand'])
    expect(offered('label')).toEqual([
      'Open each with the app of the OS for its type',
      'Print the paths',
      'Copy the paths to the clipboard',
      'Copy the command of the search to the clipboard',
    ])
    expect(offered('hint')).toEqual(['at most 3 files', undefined, undefined, undefined])
  })

  it('should ask about one file as one', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    await chooseActions(1)
    expect(asked().message).toBe('What to do with 1 file?')
  })

  it.each([
    [['open'], { open: '' }],
    [['print'], { pipe: true }],
    [['copyPaths'], { clip: 'paths' }],
    [['copyCommand'], { clip: 'command' }],
    [['open', 'print', 'copyPaths'], { open: '', pipe: true, clip: 'paths' }],
  ])('should give the actions of %j', async (chosen, actions) => {
    clack.multiselect.mockResolvedValueOnce(chosen)
    expect(await chooseActions(2)).toEqual(actions)
  })

  it.each([
    [{ open: 'code -n', pipe: true }, ['open', 'print']],
    [{ clip: 'paths' as const }, ['copyPaths']],
    [{ clip: 'command' as const }, ['copyCommand']],
    [{ pipe: false }, []],
  ])('should have those of %j chosen already', async (preselected, values) => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    await chooseActions(2, preselected)
    expect(asked().initialValues).toEqual(values)
  })

  it('should open with the launch command given, which opens more files', async () => {
    clack.multiselect.mockResolvedValueOnce(['open'])
    expect(await chooseActions(25, { open: 'code -n' })).toEqual({ open: 'code -n' })
    expect(offered('label')[0]).toBe('Open each with code -n')
    expect(offered('hint')[0]).toBe('at most 25 files')
    expect(offered('disabled')[0]).toBe(false)
  })

  it('should disable opening more files than are opened, and not have it chosen already', async () => {
    clack.multiselect.mockResolvedValueOnce(['print'])
    await chooseActions(4, { open: '', pipe: true })
    expect(offered('disabled')).toEqual([true, false, false, false])
    expect(asked().initialValues).toEqual(['print'])
  })

  it('should give nothing when the user cancels', async () => {
    clack.multiselect.mockResolvedValueOnce(clack.cancelled)
    expect(await chooseActions(2, { pipe: true })).toBeUndefined()
  })

  it('should ask again, with what was chosen, while both of the clipboard are', async () => {
    clack.multiselect.mockResolvedValueOnce(['copyPaths', 'copyCommand']).mockResolvedValueOnce(['copyPaths'])
    expect(await chooseActions(2)).toEqual({ clip: 'paths' })
    expect(clack.warn).toHaveBeenCalledExactlyOnceWith('Choose one action of the clipboard at most.')
    expect(asked(1).initialValues).toEqual(['copyPaths', 'copyCommand'])
  })
})
