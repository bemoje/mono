import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { filename } from '../src/filename'

describe(filename.name, function () {
  it('should append string at the beginning of the filename', function () {
    expect(filename('path/to/file-name.ext')).toBe('file-name')
    expect(filename('file-name.ext')).toBe('file-name')
  })
})
