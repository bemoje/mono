/** Whether loading a config file failed for what it holds or for the file system: not for a bug. */
export function isConfigFailure(error: Error): boolean {
  // Not JSON, not as the schema says, or a failure of the file system
  return error.cause instanceof SyntaxError || error.name === 'SchemaValidationError' || 'syscall' in error
}
