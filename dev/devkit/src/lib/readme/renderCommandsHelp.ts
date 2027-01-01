import type { Command } from '@bemoje/cli/Command'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command line has
type AnyCommand = Command<any, any, any, any>

// of every machine, whatever its terminal
const HELP_WIDTH = 120

/**
 * The help of a command line and of each command below it, without colors and at a fixed width, in the order of the
 * tree, each under a heading of the command as typed. A hidden command is left out, with those below it. Sets the
 * width in the help settings of the command line.
 */
export function renderCommandsHelp(cli: AnyCommand): string {
  cli.setHelpSettings({ helpWidth: HELP_WIDTH })
  return renderSections(cli, cli.name).join('\n\n')
}

function renderSections(command: AnyCommand, typed: string): string[] {
  // first: rendering the help adds the commands of plugins
  const help = command.renderHelp({ noColor: true })
  const subcommands = Object.values(command.commands) as AnyCommand[]
  return [
    renderSection(typed, help),
    ...subcommands
      .filter(({ hideFromHelp }) => {
        return !hideFromHelp
      })
      .flatMap((sub) => {
        return renderSections(sub, `${typed} ${sub.name}`)
      }),
  ]
}

function renderSection(typed: string, help: string): string {
  const text = help.replaceAll(/[^\S\n]+$/gm, '').trimEnd()
  return `### \`${typed}\`\n\n\`\`\`text\n${text}\n\`\`\``
}
