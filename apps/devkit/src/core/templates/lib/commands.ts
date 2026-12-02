import { StringTemplateStrategy } from '@bemoje/template/StringTemplateStrategy'
import { Template } from '@bemoje/template/Template'
import { Type } from '@sinclair/typebox'

/** The content of each command template: the command line, with `{{variables}}` for what differs per run. */
export type CommandTemplateContents = {
  addDependency: string
  addDevDependency: string
  removeDependency: string
  openFileInIDE: string
}

// What devkit.config.json starts out with
const BUILT_IN: CommandTemplateContents = {
  addDependency: 'yarn add {{dependency}}',
  addDevDependency: 'yarn add {{dependency}} -D',
  removeDependency: 'yarn workspace {{workspace}} remove {{dependency}}',
  openFileInIDE: 'code {{filepath}}',
}

/**
 * The templates of the commands that devkit runs. With no content they are the built-in ones, which is what the config
 * file (devkit.config.json) starts out with. Given the content of the config file, they are what was changed there.
 *
 * @throws {Error} If a content leaves out a variable of its template.
 */
export function createCommandTemplates(contents: Partial<CommandTemplateContents> = {}) {
  const { addDependency, addDevDependency, removeDependency, openFileInIDE } = { ...BUILT_IN, ...contents }
  return {
    addDependency: new Template({
      strategy: new StringTemplateStrategy(),
      optionsSchema: Type.Object({ dependency: Type.String() }),
      template: addDependency,
    }),
    addDevDependency: new Template({
      strategy: new StringTemplateStrategy(),
      optionsSchema: Type.Object({ dependency: Type.String() }),
      template: addDevDependency,
    }),
    removeDependency: new Template({
      strategy: new StringTemplateStrategy(),
      optionsSchema: Type.Object({ workspace: Type.String(), dependency: Type.String() }),
      template: removeDependency,
    }),
    openFileInIDE: new Template({
      strategy: new StringTemplateStrategy(),
      optionsSchema: Type.Object({ filepath: Type.String() }),
      template: openFileInIDE,
    }),
  }
}

export const commands = createCommandTemplates()
