import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { prefixFilename } from './prefixFilename'

describe(prefixFilename.name, function () {
  it('should append string at the beginning of the filename', function () {
    expect(prefixFilename('path/to/file-name.ext', 'new-')).toBe('path/to/new-file-name.ext')
  })

  it('should keep the rest of the path as it is', () => {
    expect(prefixFilename('./a/file.ext', 'new-')).toBe('./a/new-file.ext')
    expect(prefixFilename('c:/a/f.txt', 'x-')).toBe('c:/a/x-f.txt')
    expect(prefixFilename('C:/f.txt', 'x-')).toBe('C:/x-f.txt')
    expect(prefixFilename('//server/share/f.txt', 'x-')).toBe('//server/share/x-f.txt')
    expect(prefixFilename('a//b/f.txt', 'x-')).toBe('a/b/x-f.txt')
    expect(prefixFilename('f', 'x-')).toBe('x-f')
  })

  it('should put the string before the dot of a dotfile', () => {
    expect(prefixFilename('a/.gitignore', 'x-')).toBe('a/x-.gitignore')
  })
})
