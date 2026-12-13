import { Readable } from 'stream'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { streamToString } from '../streamToString'

describe('streamToString', () => {
  it('should return an empty string for an empty stream', async () => {
    const stream = new Readable()
    stream.push(null)
    const result = await streamToString(stream)
    expect(result).toEqual('')
  })

  it('should return a string with the same contents as the stream', async () => {
    const stream = new Readable()
    stream.push('hello ')
    stream.push('world!')
    stream.push(null)
    const result = await streamToString(stream)
    expect(result).toEqual('hello world!')
  })

  it('should handle large streams', async () => {
    const stream = new Readable()
    for (let i = 0; i < 100000; i++) {
      const value = i % 10
      stream.push(value.toString())
    }
    stream.push(null)
    const result = await streamToString(stream)
    expect(result.length).toBe(100000)
  })

  it('should reject with the error of the stream when it fails after it gave a chunk', async () => {
    const stream = new Readable({ read() {} })
    stream.push('hello ')
    const result = streamToString(stream)
    stream.destroy(new Error('stream failed'))
    await expect(result).rejects.toThrow('stream failed')
  })

  it('should reject for a stream that fails before it gives anything', async () => {
    const stream = new Readable({ read() {} })
    stream.destroy(new Error('stream failed'))
    await expect(streamToString(stream)).rejects.toThrow('stream failed')
  })
})
