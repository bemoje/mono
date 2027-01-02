/** The type of the value of a new argument: one of its choices, or any string when it has none. */
export type InferAddedArgumentType<Opts> = Opts extends { choices: infer C extends string[] } ? C[number] : string
