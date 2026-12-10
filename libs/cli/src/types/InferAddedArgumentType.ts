/** The type of the value of an argument that is added with these options: one of its `choices`, or any string */
export type InferAddedArgumentType<Opts> = Opts extends { choices: infer C extends string[] } ? C[number] : string
