import { createLibIndexFiles } from '../createLibIndexFiles'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(createLibIndexFiles.name, () => {
  it.todo('should take exports only from src and src/types')
  it.todo('should skip test files and temp files')
  it.todo('should report a default export as a problem')
})
