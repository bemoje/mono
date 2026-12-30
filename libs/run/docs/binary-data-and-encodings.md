# Binary data and encodings

Output is text in UTF-8 unless you say otherwise. Every example assumes that what it calls is imported from `@bemoje/run`.

## Bytes out

An archive, an image, anything that is not text. As text it would be damaged.

```ts
const { stdout: tar } = await runProgram('git', ['archive', '--format=tar', 'HEAD'], { encoding: 'buffer' })
console.log(tar.byteLength)
```

## Bytes in

```ts
import { readFile } from 'node:fs/promises'

const image = await readFile('logo.png')
const { stdout: info } = await runProgram('magick', ['identify', '-'], { input: image })
```

## Bytes in and out

A filter: compress, convert, encrypt.

```ts
import { readFile, writeFile } from 'node:fs/promises'

const { stdout: webp } = await runProgram('magick', ['-', 'webp:-'], {
  input: await readFile('logo.png'),
  encoding: 'buffer',
})
await writeFile('logo.webp', webp)
```

## Straight to a file, never in memory

For anything big, let the child write the file.

```ts
await runProgram('pg_dump', ['--format=custom', 'shop'], { stdout: { file: 'shop.dump' } })
```

## Compressed on the way to a file

```ts
import { createGzip } from 'node:zlib'

await runProgram('pg_dump', ['shop'], {
  stdout: [{ transform: createGzip() }, { file: 'shop.sql.gz' }],
  encoding: 'buffer',
})
```

## As a hex or base64 string

A checksum or a key to put in JSON.

```ts
const { stdout: key } = await runProgram('openssl', ['rand', '32'], { encoding: 'base64' })
const { stdout: digest } = await runProgram('openssl', ['dgst', '-sha256', '-binary', 'package.json'], {
  encoding: 'hex',
})
```

## Text that is not UTF-8

A Windows tool that writes UTF-16, as `wsl.exe` does.

```ts
const { stdout } = await runProgram('wsl', ['--status'], { encoding: 'utf16le' })
```

## Chunks of bytes while it runs

Count or hash a stream without keeping it.

```ts
import { createHash } from 'node:crypto'

const hash = createHash('sha256')
for await (const chunk of runProgram('git', ['archive', 'HEAD'], { encoding: 'buffer', buffer: false })) {
  hash.update(chunk)
}
console.log(hash.digest('hex'))
```

## Text with characters outside ASCII

Names with `æøå` or emoji arrive right from every function. For `runPwshCommand` and `runCmdCommand` the output is set to UTF-8 for you.

```ts
const { stdout } = await runPwshCommand('"Blåbærgrød 🫐"')
```

## A `.ps1` file is not set to UTF-8

A file runs as it is. If its output has such characters, set the encoding in the file, or run its content as code.

```ts
import { readFile } from 'node:fs/promises'

const { stdout } = await runPwshCommand(await readFile('ops/report.ps1', 'utf8'))
```
