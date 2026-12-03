import { createCommandTemplates } from './commands'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(createCommandTemplates.name, () => {
  it('should open a file in VS Code by the built-in command', () => {
    expect(createCommandTemplates().openFileInIDE.renderString({ filepath: '/some/file.ts' })).toBe(
      'code /some/file.ts'
    )
  })

  it('should render the command it is given in place of the built-in one', () => {
    const configured = createCommandTemplates({ openFileInIDE: 'idea {{filepath}}' })
    expect(configured.openFileInIDE.renderString({ filepath: '/some/file.ts' })).toBe('idea /some/file.ts')
  })

  it('should refuse a command that leaves out a variable of the template', () => {
    expect(() => createCommandTemplates({ openFileInIDE: 'idea' })).toThrow(
      'Template does not include variable: filepath'
    )
  })
})
