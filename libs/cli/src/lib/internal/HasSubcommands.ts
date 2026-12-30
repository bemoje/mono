/** Whether subcommands are typed: those added one by one. False for none, and for subcommands of no particular name. */
export type HasSubcommands<Subs> = string extends keyof Subs ? false : [keyof Subs] extends [never] ? false : true
