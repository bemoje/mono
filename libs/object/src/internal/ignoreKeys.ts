/**
 * Keys always present in any class object.
 */
export const ignoreKeys = ['length', 'name', 'prototype'] as const
export type IgnoreKey = (typeof ignoreKeys)[number]
