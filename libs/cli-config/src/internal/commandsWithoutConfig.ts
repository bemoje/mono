import type { ICommand } from '@bemoje/cli/ICommand'

/** The commands that run, with those below them, also with a config that is not valid. */
export const commandsWithoutConfig: WeakSet<ICommand> = new WeakSet()
