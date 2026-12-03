type AcceptedTypes = number | string | boolean | Date | undefined

export type UnformattedIndexSignature = { [key: string]: AcceptedTypes }

type From<T> = (value: T) => string

export type ToStringFormatter<T extends UnformattedIndexSignature, K extends keyof T = keyof T> = {
  key: K
  format: From<T[K]>
}

export type DefaultToStringFormatter<T extends UnformattedIndexSignature, K extends keyof T = keyof T> = {
  format: From<T[K]>
}
