import type { ICommand } from '@bemoje/cli/ICommand'

/**
 * The subcommands of a command as a list, those below a command nested under it, each with its summary, or the first
 * line of its description. A hidden command is left out.
 */
export function renderCommandList({ commands }: Pick<ICommand, 'commands'>, depth = 0): string {
  return Object.values(commands)
    .filter(({ hidden }) => {
      return !hidden
    })
    .flatMap((command) => {
      const about = command.summary || command.description.split('\n')[0]
      return [
        `${'  '.repeat(depth)}- \`${command.name}\`${about ? ` - ${about}` : ''}`,
        renderCommandList(command, depth + 1),
      ]
    })
    .filter(Boolean)
    .join('\n')
}
