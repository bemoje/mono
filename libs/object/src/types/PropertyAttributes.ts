/**
 * The attributes of a property, apart from its value or its accessors. An accessor has no `'writable'`.
 */
export type PropertyAttributes = Pick<PropertyDescriptor, 'configurable' | 'enumerable' | 'writable'>
