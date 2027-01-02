import type { Help } from '../../Help'
import type { ICommand } from '../../types/ICommand'
import { ensureEndsWith } from '@bemoje/string/ensureEndsWith'
import { getCommandOptions } from '../../getCommandOptions'
import { startCase } from 'es-toolkit/string/startCase'

/**
 * Gives the lines of the help after the usage line, in sections: the description, the arguments, the options, the
 * subcommands and the examples.
 *
 * Every text comes from a method of `help`, because an extension of the help may have replaced it.
 */
export function sectionLinesOf(help: Help, cmd: ICommand, termWidth: number): string[] {
  return [
    ...descriptionLines(help),
    ...argumentLines(help, termWidth),
    ...optionLines(help, help.effectiveCommand(), termWidth),
    ...commandLines(help, cmd, termWidth),
    ...exampleLines(help),
  ]
}

function descriptionLines(help: Help): string[] {
  const description = help.commandDescription()
  return description ? [help.fitToWidth(help.styleCommandDescription(description), help.helpWidth), ''] : []
}

function argumentLines(help: Help, termWidth: number): string[] {
  const items = help.visibleArguments().map((argument) => {
    const term = help.styleArgumentTerm(help.argumentTerm(argument))
    return help.formatItem(term, termWidth, help.styleArgumentDescription(help.argumentDescription(argument)))
  })
  return help.formatItemList('Arguments', items)
}

function optionLines(help: Help, cmd: ICommand, termWidth: number): string[] {
  const visible = help.visibleOptions()
  const groups = help.groupItems(getCommandOptions(cmd), visible, (option) => {
    return option.group == null ? 'Options' : ensureEndsWith(startCase(option.group), ' Options').trim()
  })
  return [...groups].flatMap(([group, options]) => {
    const items = options.map((option) => {
      const term = help.styleOptionTerm(help.optionTerm(option, visible))
      return help.formatItem(term, termWidth, help.styleOptionDescription(help.optionDescription(option)))
    })
    return help.formatItemList(group, items)
  })
}

function commandLines(help: Help, cmd: ICommand, termWidth: number): string[] {
  const visible = help.visibleCommands()
  const inOrderOfGroups = help.sortSubcommands ? visible : Object.values(cmd.commands)
  const groups = help.groupItems(inOrderOfGroups, visible, (sub) => {
    return help.commandGroup(sub)
  })
  return [...groups].flatMap(([group, commands]) => {
    const items = commands
      .flatMap((sub) => {
        return help.withDescendants(sub)
      })
      .map((sub) => {
        const term = help.styleSubcommandTerm(help.subcommandTerm(sub))
        return help.formatItem(term, termWidth, help.styleSubcommandDescription(help.subcommandDescription(sub)))
      })
    return help.formatItemList(group, items)
  })
}

function exampleLines(help: Help): string[] {
  const examples = help.commandExamples().map(([commandLine, description = '']) => {
    return { term: help.styleExampleTerm(commandLine), description: help.styleExampleDescription(description) }
  })
  const termWidth = Math.max(
    0,
    ...examples.map(({ term }) => {
      return help.displayWidth(term)
    })
  )
  const items = examples.map(({ term, description }) => {
    return help.formatItem(term, termWidth, description)
  })
  return help.formatItemList('Examples', items)
}
