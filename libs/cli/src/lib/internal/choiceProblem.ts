/** What is wrong with a value that has to be among choices, each value of a list on its own. Nothing when allowed. */
export function choiceProblem(value: unknown, choices: readonly string[] | undefined): string | undefined {
  const isAllowed =
    !choices ||
    value === undefined ||
    [value].flat().every((one) => {
      return choices.includes(one as string)
    })
  return isAllowed
    ? undefined
    : `Got \`${value}\`. Accepted values: [${choices
        .map((c) => {
          return `\`${c}\``
        })
        .join(',')}]`
}
