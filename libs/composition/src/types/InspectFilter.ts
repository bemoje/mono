import type { InspectorTarget } from './InspectorTarget'

export type InspectFilter = <T extends InspectorTarget>(
  this: T,
  value: unknown,
  key: string | symbol,
  depth: number,
  object: T
) => boolean
