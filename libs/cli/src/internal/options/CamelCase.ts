/** The name that an option is read by: its long flag in camel case, with the capitals that the flag has. */
export type CamelCase<Long extends string> = Long extends `${infer Word}-${infer Rest}`
  ? `${Word}${Capitalize<CamelCase<Rest>>}`
  : Long
