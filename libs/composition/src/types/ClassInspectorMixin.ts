import type { InspectorOptions } from './InspectorOptions'

export type ClassInspectorMixin = typeof Function.prototype & { inspector: InspectorOptions }
