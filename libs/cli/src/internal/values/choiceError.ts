/**
 * Says why a value is not among the `choices`, or gives undefined when it is. Every value of a list has to be among
 * them. When the choices are numbers, the value is compared as a number.
 */
export function choiceError(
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
