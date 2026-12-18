/** Whether subcommands are typed: those `addCommand` added. False for none, and for `SubCommands`, which names none. */
export type HasSubcommands<Subs> = string extends keyof Subs ? false : [keyof Subs] extends [never] ? false : true
