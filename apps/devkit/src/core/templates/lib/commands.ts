import type { DevkitCommandTemplates } from '@bemoje/monorepo/defineRepoConfig'
import { StringTemplateStrategy } from '@bemoje/template/StringTemplateStrategy'
import { Template } from '@bemoje/template/Template'
import { Type } from '@sinclair/typebox'

// What a repo gets that sets none of them in the devkit part of its repo.config.ts
const BUILT_IN: DevkitCommandTemplates = {
  openFileInIDE: 'code {{filepath}}',
}

/**
 * The templates of the commands that devkit runs: the built-in ones, with those the repo sets in the devkit part of
 * its repo.config.ts (`templates.commands`) in their place.
 *
 * @throws {Error} If a content leaves out a variable of its template.
 */
export function createCommandTemplates(contents: Partial<DevkitCommandTemplates> = {}) {
  const { openFileInIDE } = { ...BUILT_IN, ...contents }
  return {
    openFileInIDE: new Template({
      strategy: new StringTemplateStrategy(),
      optionsSchema: Type.Object({ filepath: Type.String() }),
      template: openFileInIDE,
    }),
  }
}
