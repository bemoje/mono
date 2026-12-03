/** Helper type for extracting argument name from usage pattern */
export type InferAddedArgumentType<Opts> = Opts extends { choices: infer C extends string[] } ? C[number] : string
