/**
 * Whether the type of a command tells the names of its subcommands. It is false when there are none, and when the type
 * only says that there can be some.
 */
export type HasSubcommands<Subs> = string extends keyof Subs ? false : [keyof Subs] extends [never] ? false : true
