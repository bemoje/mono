export function declared(): void {}

export class Declared {}

export class Renamed {
  static readonly name = 'other'
}

export const arrow = (): void => {}

export const named = function inner(): void {}

export const made = arrow.bind(null)

export default function byDefault(): void {}
