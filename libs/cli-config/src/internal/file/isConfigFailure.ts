/**
 * Whether an error is about the config itself: a file that is not JSON, a content with a mistake, or a file that cannot
 * be read or written. Any other error is a bug.
 */
export function isConfigFailure(error: Error): boolean {
  return error.cause instanceof SyntaxError || error.name === 'SchemaValidationError' || 'syscall' in error
}
