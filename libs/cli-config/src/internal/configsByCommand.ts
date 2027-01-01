import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptConfig } from './KeptConfig'

/** The config of each command that took one. Weak, so a tree of commands takes its state with it. */
export const configsByCommand: WeakMap<ICommand, KeptConfig> = new WeakMap()
