import type { GivenOption } from '../../types/GivenOption'
import type { ICommand } from '../../types/ICommand'

/** Gives the options to use in place of those typed on a command line of the command. */
export type InputTransform = (given: readonly GivenOption[], cmd: ICommand) => GivenOption[]
