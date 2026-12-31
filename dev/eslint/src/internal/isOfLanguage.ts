import { getSystemErrorMap } from 'node:util'

const KEYWORDS = wordsOf(`
  abstract accessor any as asserts async await bigint boolean break case catch class const continue debugger
  declare default delete do else enum export extends false finally for from function get global if implements
  import in infer instanceof interface is keyof let module namespace never new null number object of out
  override package private protected public readonly return satisfies set static string super switch symbol
  this throw true try type typeof undefined unique unknown using var void while with yield
`)

const CALLED_KEYWORDS = wordsOf('catch for function if import super switch typeof while')

const BUILT_INS = wordsOf(`
  AggregateError Array ArrayBuffer AsyncDisposableStack AsyncFunction AsyncGenerator AsyncGeneratorFunction
  AsyncIterator Atomics BigInt BigInt64Array BigUint64Array Boolean DataView Date DisposableStack Error
  EvalError FinalizationRegistry Float16Array Float32Array Float64Array Function Generator GeneratorFunction
  Infinity Int16Array Int32Array Int8Array Intl Iterator JSON Map Math NaN Number Object Promise Proxy
  RangeError ReferenceError Reflect RegExp Set SharedArrayBuffer String SuppressedError Symbol SyntaxError
  Temporal TypeError URIError Uint16Array Uint32Array Uint8Array Uint8ClampedArray WeakMap WeakRef WeakSet
  arguments decodeURI decodeURIComponent encodeURI encodeURIComponent escape eval globalThis isFinite isNaN
  parseFloat parseInt unescape
`)

const TYPES_OF_TYPESCRIPT = wordsOf(`
  ArrayLike AsyncIterable AsyncIterableIterator Awaited Capitalize ConstructorParameters Exclude Extract
  InstanceType Iterable IterableIterator Lowercase NoInfer NonNullable Omit OmitThisParameter Parameters
  Partial Pick PromiseLike PropertyDescriptor PropertyKey Readonly ReadonlyArray ReadonlyMap ReadonlySet Record
  Required ReturnType TemplateStringsArray ThisParameterType ThisType Uncapitalize Uppercase
`)

// Without the names that a project may well give to something of its own
const GLOBALS_OF_NODE = wordsOf(`
  AbortController AbortSignal Buffer DOMException NodeJS TextDecoder TextEncoder URL URLSearchParams __dirname
  __filename clearInterval clearTimeout console exports fetch process queueMicrotask require setImmediate
  setInterval setTimeout structuredClone
`)

// What a system calls its errors and signals
const SYSTEM_ERRORS = [...getSystemErrorMap().values()].flatMap(([name]) => {
  return name.startsWith('E') ? [name] : []
})
const SIGNAL = /^SIG[A-Z\d]{2,}$/

const GLOBALS = new Set([...BUILT_INS, ...TYPES_OF_TYPESCRIPT, ...GLOBALS_OF_NODE, ...SYSTEM_ERRORS])

const OF_THE_MODULE = /^(?:import\.meta|new\.target|module\.exports)(?:\.|$)/

/** Whether a name is of the language or its runtime, or a member of one that is. */
export function isOfLanguage(name: string, { isCalled }: { isCalled: boolean }): boolean {
  const [head = name] = name.split('.')
  const isAlone = head === name
  const keywords = isCalled ? CALLED_KEYWORDS : KEYWORDS
  return GLOBALS.has(head) || SIGNAL.test(name) || OF_THE_MODULE.test(name) || (isAlone && keywords.has(name))
}

function wordsOf(list: string): Set<string> {
  return new Set(list.trim().split(/\s+/))
}
