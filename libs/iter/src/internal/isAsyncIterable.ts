/** Whether the value is iterated with `for await`: a stream, an async generator. */
export function isAsyncIterable(value: unknown): value is AsyncIterable<unknown> {
  return value !== null && value !== undefined && Symbol.asyncIterator in new Object(value)
}
