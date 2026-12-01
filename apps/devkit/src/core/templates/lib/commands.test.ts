import { commands } from './commands'
import { createCommandTemplates } from './commands'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('template commands', () => {
  it('should export addDependency template', () => {
    expect(commands.addDependency).toBeDefined()
    const result = commands.addDependency.renderString({ dependency: 'lodash' })
    expect(result).toBe('yarn add lodash')
  })

  it('should export addDevDependency template', () => {
    expect(commands.addDevDependency).toBeDefined()
    const result = commands.addDevDependency.renderString({ dependency: 'vitest' })
    expect(result).toBe('yarn add vitest -D')
  })

  it('should export removeDependency template', () => {
    expect(commands.removeDependency).toBeDefined()
    const result = commands.removeDependency.renderString({ workspace: '@bemoje/test', dependency: 'lodash' })
    expect(result).toBe('yarn workspace @bemoje/test remove lodash')
  })

  it('should export openFileInIDE template', () => {
    expect(commands.openFileInIDE).toBeDefined()
    const result = commands.openFileInIDE.renderString({ filepath: '/some/file.ts' })
    expect(result).toBe('code /some/file.ts')
  })

  describe(createCommandTemplates.name, () => {
    it('should render the command it is given in place of the built-in one', () => {
      const configured = createCommandTemplates({ openFileInIDE: 'idea {{filepath}}' })
      expect(configured.openFileInIDE.renderString({ filepath: '/some/file.ts' })).toBe('idea /some/file.ts')
    })

    it('should keep the built-in command of the templates it is given nothing for', () => {
      const configured = createCommandTemplates({ openFileInIDE: 'idea {{filepath}}' })
      expect(configured.addDependency.renderString({ dependency: 'lodash' })).toBe('yarn add lodash')
    })

    it('should refuse a command that leaves out a variable of the template', () => {
      expect(() => createCommandTemplates({ openFileInIDE: 'idea' })).toThrow(
        'Template does not include variable: filepath'
      )
    })
  })
})
