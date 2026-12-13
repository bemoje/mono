/**
 * The width of the console's pane, dragged at the border between the list and the pane. The width is kept in this
 * browser, read once at start and written when a drag or a key ends; a value that is no whole number between the
 * smallest and `STORED_MAX_WIDTH_PX` is taken for none. It is shown clamped to what `area` has room for, the kept
 * value is not lost by a small window. Its keys are the table's (scope `splitter`), while the border has the focus.
 */
import { computed } from 'vue'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { readStored } from '../utils/storage'
import { ref } from 'vue'
import { useKeys } from './useKeys'
import { writeStored } from '../utils/storage'

const STORAGE_KEY = 'work.paneWidth'
const DEFAULT_WIDTH_PX = 480
/** Below this the pane's chips and buttons no longer reflow into its width. */
const MIN_WIDTH_PX = 320
/** The list keeps at least this: its title, chips and the time of a row. */
const LIST_MIN_WIDTH_PX = 480
const STORED_MAX_WIDTH_PX = 4000
const KEY_STEP_PX = 24

function readStoredWidth(): number {
  const width = Number(readStored('localStorage', STORAGE_KEY))
  return Number.isInteger(width) && width >= MIN_WIDTH_PX && width <= STORED_MAX_WIDTH_PX
    ? width
    : DEFAULT_WIDTH_PX
}

function writeStoredWidth(width: number): void {
  writeStored('localStorage', STORAGE_KEY, String(Math.round(width)))
}

/** `area` is the element that holds the list and the pane, `border` the one dragged between them. */
export function usePaneWidth(area: () => HTMLElement | null, border: () => HTMLElement | null) {
  const keptWidth = ref(readStoredWidth())
  const areaWidth = ref(window.innerWidth)
  const isDragging = ref(false)
  let drag: { readonly x: number; readonly width: number } | undefined
  let observer: ResizeObserver | undefined

  const maxPaneWidth = computed(() => {
    return Math.max(MIN_WIDTH_PX, areaWidth.value - LIST_MIN_WIDTH_PX)
  })
  const paneWidth = computed(() => {
    return clampWidth(keptWidth.value)
  })
  /** For the element that holds the list and the pane: the grid reads `--pane-width`. */
  const paneStyle = computed(() => {
    return { '--pane-width': `${paneWidth.value}px` }
  })

  function clampWidth(width: number): number {
    return Math.min(Math.max(width, MIN_WIDTH_PX), maxPaneWidth.value)
  }

  function beginDrag(event: PointerEvent): void {
    if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, width: paneWidth.value }
    isDragging.value = true
  }

  function dragTo(event: PointerEvent): void {
    if (drag) {
      keptWidth.value = clampWidth(drag.width + drag.x - event.clientX)
    }
  }

  function endDrag(): void {
    if (drag) {
      drag = undefined
      isDragging.value = false
      writeStoredWidth(paneWidth.value)
    }
  }

  function setAndStoreWidth(width: number): void {
    keptWidth.value = clampWidth(width)
    writeStoredWidth(paneWidth.value)
  }

  useKeys(
    'splitter',
    {
      wider: () => {
        setAndStoreWidth(paneWidth.value + KEY_STEP_PX)
      },
      narrower: () => {
        setAndStoreWidth(paneWidth.value - KEY_STEP_PX)
      },
      narrowest: () => {
        setAndStoreWidth(MIN_WIDTH_PX)
      },
      widest: () => {
        setAndStoreWidth(maxPaneWidth.value)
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
    paneStyle,
    isDragging,
    paneWidth,
    minPaneWidth: MIN_WIDTH_PX,
    maxPaneWidth,
    beginDrag,
    dragTo,
    endDrag,
    resetPaneWidth: () => {
      setAndStoreWidth(DEFAULT_WIDTH_PX)
    },
  }
}
