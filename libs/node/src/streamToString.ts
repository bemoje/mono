import { Readable } from 'stream'

/**
 * Drain a Readable into a string.
 * @returns A promise that resolves to a string, and rejects with the error of the stream when it fails.
 */
export async function streamToString(/** A stream of string chunks. */ stream: Readable): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString()
}
