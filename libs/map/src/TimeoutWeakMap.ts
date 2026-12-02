// What setTimeout returns: an object in node, a number in a browser
type Timer = ReturnType<typeof setTimeout>

/**
 * A WeakMap with automatic timeout-based expiry for entries.
 *
 * Entries are automatically removed after a specified timeout period.
 * Accessing an entry refreshes its timeout, extending its lifetime.
 * This is useful for caching scenarios where you want automatic cleanup
 * of unused entries while keeping frequently accessed ones alive.
 *
 * It uses only the timers that every platform has. In node a timer does not keep the process alive.
 */
export class TimeoutWeakMap<K extends object, V> {
  // For each key: its value, the timer that removes it, and the timeout that the timer was started with
  protected readonly wmap = new WeakMap<K, [V, Timer, number]>()

  /**
   * @param timeoutMs Default timeout in milliseconds for entries
   */
  constructor(readonly timeoutMs: number) {}

  /**
   * Retrieves the value for the given key and refreshes its timeout.
   *
   * @param key The key to retrieve
   * @returns The value if found, undefined otherwise
   */
  get(key: K): V | undefined {
    const entry = this.wmap.get(key)
    if (!entry) {
      return undefined
    }
    this.refresh(key, entry)
    return entry[0]
  }

  /**
   * Sets a key-value pair with an optional custom timeout.
   *
   * @param key The key to set
   * @param value The value to associate with the key
   * @param timeoutMs Optional timeout override for this entry
   * @returns This instance for chaining
   */
  set(key: K, value: V, timeoutMs: number = this.timeoutMs): this {
    // The timer of an entry that this one replaces would remove this one when its own time is over
    const replaced = this.wmap.get(key)
    if (replaced) {
      clearTimeout(replaced[1])
    }
    this.wmap.set(key, [value, this.startTimer(key, timeoutMs), timeoutMs])
    return this
  }

  /**
   * Removes a key-value pair and clears its timeout.
   *
   * @param key The key to delete
   * @returns True if the key existed and was deleted, false otherwise
   */
  delete(key: K): boolean {
    const entry = this.wmap.get(key)
    if (!entry) {
      return false
    }
    clearTimeout(entry[1])
    return this.wmap.delete(key)
  }

  /**
   * Checks if a key exists in the map.
   * Does not refresh the timeout.
   *
   * @param key The key to check
   * @returns True if the key exists, false otherwise
   */
  has(key: K): boolean {
    return this.wmap.has(key)
  }

  /**
   * Loads multiple key-value pairs into the map.
   *
   * @param entries Iterable of key-value pairs to load
   * @param timeoutMs Optional timeout override for all entries
   * @returns This instance for chaining
   */
  load(entries: Iterable<[K, V]>, timeoutMs?: number): this {
    for (const [key, value] of entries) {
      this.set(key, value, timeoutMs)
    }
    return this
  }

  /**
   * Updates an existing value or creates a new one using an update function.
   *
   * @param key The key to update
   * @param update Function that receives the current value and returns the new value
   * @returns This instance for chaining
   */
  update(key: K, update: (value: V | undefined, key: K, map: this) => V): this {
    return this.set(key, update(this.get(key), key, this))
  }

  /**
   * Gets a value or creates it using a factory function if it doesn't exist.
   * Refreshes timeout if the value exists.
   *
   * @param key The key to get or create
   * @param factory Function to create the value if it doesn't exist
   * @param timeoutMs Optional timeout override for new entries
   * @returns The existing or newly created value
   */
  getOrDefault(key: K, factory: (key: K, map: this) => V, timeoutMs?: number): V {
    const entry = this.wmap.get(key)
    if (entry) {
      this.refresh(key, entry)
      return entry[0]
    } else {
      const value = factory(key, this)
      this.set(key, value, timeoutMs)
      return value
    }
  }

  /**
   * Gives an entry its whole time again: its timer is stopped and a new one is started, with the timeout the entry was
   * set with.
   */
  protected refresh(key: K, entry: [V, Timer, number]): void {
    clearTimeout(entry[1])
    entry[1] = this.startTimer(key, entry[2])
  }

  /**
   * Starts the timer that removes the entry of a key.
   */
  protected startTimer(key: K, timeoutMs: number): Timer {
    const timer: unknown = setTimeout(() => {
      this.delete(key)
    }, timeoutMs)
    // In node a timer is an object that can be told not to keep the process alive. In a browser it is a number.
    if (typeof timer === 'object' && timer !== null && 'unref' in timer && typeof timer.unref === 'function') {
      timer.unref()
    }
    return timer as Timer
  }
}
