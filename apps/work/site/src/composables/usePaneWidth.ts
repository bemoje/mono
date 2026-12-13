/**
 * The width of the console's pane, dragged at the border between the list and the pane. The width is kept in this
 * browser, read once at start and written when a drag or a key ends; a value that is no whole number between the
 * smallest and `STORED_MAX` is taken for none. It is shown clamped to what `area` has room for, the kept value is
 * not lost by a small window. Its keys are the table's (scope `splitter`), while the border has the focus.
 */
import { computed } from 'vue'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { ref } from 'vue'
import { useKeys } from './useKeys'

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

function storeWidth(width: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Math.round(width)))
  } catch {
    // No storage (blocked, full): the width then lasts as long as the page
  }
}

/** `area` is the element that holds the list and the pane, `border` the one dragged between them. */
export function usePaneWidth(area: () => HTMLElement | null, border: () => HTMLElement | null) {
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

  function clampAndKeep(next: number): void {
    kept.value = Math.min(Math.max(next, MIN_WIDTH), max.value)
  }

  function beginDrag(event: PointerEvent): void {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, width: width.value }
    dragging.value = true
  }

  function dragTo(event: PointerEvent): void {
    if (drag) {
      clampAndKeep(drag.width + drag.x - event.clientX)
    }
  }

  function endDrag(): void {
    if (drag) {
      drag = undefined
      dragging.value = false
      storeWidth(width.value)
    }
  }

  function setAndStore(next: number): void {
    clampAndKeep(next)
    storeWidth(width.value)
  }

  useKeys(
    'splitter',
    {
      wider: () => {
        setAndStore(width.value + STEP)
      },
      narrower: () => {
        setAndStore(width.value - STEP)
      },
      narrowest: () => {
        setAndStore(MIN_WIDTH)
      },
      widest: () => {
        setAndStore(max.value)
      },
    },
    () => {
      const element = border()
      return element !== null && document.activeElement === element
    }
  )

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
    beginDrag,
    dragTo,
    endDrag,
    reset: () => {
      setAndStore(DEFAULT_WIDTH)
    },
  }
}
