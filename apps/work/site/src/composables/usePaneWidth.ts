/**
 * The width of the console's pane, dragged at the border between the list and the pane. The width is kept in this
 * browser, read once at start and written when a drag or a key ends; a value that is no whole number between the
 * smallest and `STORED_MAX` is taken for none. It is shown clamped to what `area` has room for, the kept value is
 * not lost by a small window.
 */
import { computed } from 'vue'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { ref } from 'vue'

const STORAGE_KEY = 'work.paneWidth'
const DEFAULT_WIDTH = 480
/** Below this the pane's chips and buttons no longer reflow into its width. */
const MIN_WIDTH = 320
/** The list keeps at least this: its title, chips and the time of a row. */
const LIST_MIN_WIDTH = 480
const STORED_MAX = 4000
const STEP = 24

function storedWidth(): number {
  try {
    const width = Number(localStorage.getItem(STORAGE_KEY))
    return Number.isInteger(width) && width >= MIN_WIDTH && width <= STORED_MAX ? width : DEFAULT_WIDTH
  } catch {
    return DEFAULT_WIDTH
  }
}

function store(width: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Math.round(width)))
  } catch {
    // No storage (blocked, full): the width then lasts as long as the page
  }
}

/** `area` is the element that holds the list and the pane. */
export function usePaneWidth(area: () => HTMLElement | null) {
  const kept = ref(storedWidth())
  const areaWidth = ref(window.innerWidth)
  const dragging = ref(false)
  let drag: { readonly x: number; readonly width: number } | undefined
  let observer: ResizeObserver | undefined

  const max = computed(() => {
    return Math.max(MIN_WIDTH, areaWidth.value - LIST_MIN_WIDTH)
  })
  const width = computed(() => {
    return Math.min(Math.max(kept.value, MIN_WIDTH), max.value)
  })
  /** For the element that holds the list and the pane: the grid reads `--pane-width`. */
  const style = computed(() => {
    return { '--pane-width': `${width.value}px` }
  })

  function keep(next: number): void {
    kept.value = Math.min(Math.max(next, MIN_WIDTH), max.value)
  }

  function begin(event: PointerEvent): void {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, width: width.value }
    dragging.value = true
  }

  function move(event: PointerEvent): void {
    if (drag) {
      keep(drag.width + drag.x - event.clientX)
    }
  }

  function end(): void {
    if (drag) {
      drag = undefined
      dragging.value = false
      store(width.value)
    }
  }

  function set(next: number): void {
    keep(next)
    store(width.value)
  }

  /** The border moves left (wider) with Left and right with Right; Home and End go to the bounds. */
  function widthOfKey(key: string): number | undefined {
    switch (key) {
      case 'ArrowLeft':
        return width.value + STEP
      case 'ArrowRight':
        return width.value - STEP
      case 'Home':
        return MIN_WIDTH
      case 'End':
        return max.value
      default:
        return undefined
    }
  }

  function onKey(event: KeyboardEvent): void {
    const next = widthOfKey(event.key)
    if (next !== undefined && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
      event.preventDefault()
      set(next)
    }
  }

  onMounted(() => {
    const element = area()
    if (element) {
      observer = new ResizeObserver(([entry]) => {
        areaWidth.value = entry?.contentRect.width ?? areaWidth.value
      })
      observer.observe(element)
    }
  })
  onBeforeUnmount(() => {
    observer?.disconnect()
  })

  return {
    style,
    dragging,
    width,
    min: MIN_WIDTH,
    max,
    begin,
    move,
    end,
    reset: () => {
      set(DEFAULT_WIDTH)
    },
    onKey,
  }
}
