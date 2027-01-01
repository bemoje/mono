/**
 * What is wrong with a value that has to be among choices, each value of a list on its own. Nothing when allowed. With
 * numbers as choices, a value is compared as a number.
 */
export function choiceProblem(
  value: unknown,
  choices: readonly (string | number)[] | undefined
): string | undefined {
  const isAllowed =
    !choices ||
    value === undefined ||
    [value].flat().every((one) => {
      return choices.some((choice) => {
        return choice === (typeof choice === 'number' ? Number(one) : one)
      })
    })
  return isAllowed
    ? undefined
    : `Got \`${value}\`. Accepted values: [${choices
        .map((c) => {
          return `\`${c}\``
        })
        .join(',')}]`
}
