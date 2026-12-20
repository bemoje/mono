<script setup lang="ts">
import ConsoleStatusBar from './ConsoleStatusBar.vue'
import ConsoleTopBar from './ConsoleTopBar.vue'
import NarrowPaneBar from './NarrowPaneBar.vue'
import { LIST_ROWS_ID } from '../utils/focusList'
import NarrowTabs from './NarrowTabs.vue'
import { computed } from 'vue'
import { focusList } from '../utils/focusList'
import { openPane } from '../stores/narrowState'
import { isPaneOpen } from '../stores/narrowState'
import { clearFiltersAndSelection } from '../stores/placeState'
import { rowElementId } from '../utils/focusList'
import { selectedName } from '../stores/placeState'
import { shownRowName } from '../stores/placeState'
import { useKeys } from '../composables/useKeys'
import { usePaneWidth } from '../composables/usePaneWidth'
import { useTemplateRef } from 'vue'
import { watch } from 'vue'

/**
 * The frame of every place: the top bar, a list and a pane, the status bar. The places fill `tools`, `list`, `pane`
 * and `keys`; an overlay goes in `overlay`. The list's rows are one stop of Tab, a listbox: a row is an `option` with
 * the id `rowElementId` gives its name and `aria-selected`, and the selected one is the active descendant. In a
 * narrow window the list and the pane are screens of their own: a row chosen by touch or Enter shows the pane. Another
 * thing, or another row of it, is shown from the pane's top.
 */
defineProps<{ place: string }>()

const body = useTemplateRef<HTMLElement>('body')
const pane = useTemplateRef<HTMLElement>('pane')
const splitter = useTemplateRef<HTMLElement>('splitter')
const {
  paneStyle,
  isDragging,
  paneWidth,
  minPaneWidth,
  maxPaneWidth,
  beginDrag,
  dragTo,
  endDrag,
  resetPaneWidth,
} = usePaneWidth(
  () => {
    return body.value
  },
  () => {
    return splitter.value
  }
)

const activeRowId = computed(() => {
  return selectedName.value ? rowElementId(selectedName.value) : undefined
})

/** A row (an option) of the list was touched. */
function openPaneForRow(event: Event): void {
  const target = event.target instanceof Element ? event.target : undefined
  if (target?.closest('[role="option"]')) {
    openPane()
  }
}

/** Esc with the focus anywhere but the list, the pane's or a field's, brings it back to the list. */
function returnFocusToList(): boolean {
  const focused = document.activeElement
  if (!focused || focused === document.body || focused.id === LIST_ROWS_ID) {
    return false
  }
  focusList()
  return true
}

watch([selectedName, shownRowName], () => {
  pane.value?.scrollTo({ top: 0 })
})

useKeys('everywhere', {
  close: returnFocusToList,
  reset: () => {
    clearFiltersAndSelection()
    focusList()
  },
})
</script>

<template>
  <div :class="['app', 'frame', { 'pane-open': isPaneOpen }]">
    <ConsoleTopBar :place="place" />
    <NarrowTabs />
    <div ref="body" class="body" :class="{ dragging: isDragging }" :style="paneStyle">
      <section class="list" aria-label="List">
        <slot name="tools"></slot>
        <div
          :id="LIST_ROWS_ID"
          class="rows"
          role="listbox"
          tabindex="0"
          :aria-label="`The rows of ${place}`"
          :aria-activedescendant="activeRowId"
          @click="openPaneForRow"
          @keydown.enter.self="openPane">
          <slot name="list"></slot>
        </div>
      </section>
      <aside ref="pane" class="pane" aria-label="Pane">
        <NarrowPaneBar />
        <slot name="pane"></slot>
      </aside>
      <div
        ref="splitter"
        class="splitter"
        role="separator"
        aria-orientation="vertical"
        aria-label="Width of the pane"
        tabindex="0"
        :aria-valuenow="Math.round(paneWidth)"
        :aria-valuemin="minPaneWidth"
        :aria-valuemax="Math.round(maxPaneWidth)"
        @pointerdown="beginDrag"
        @pointermove="dragTo"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
        @dblclick="resetPaneWidth"></div>
    </div>
    <ConsoleStatusBar>
      <template #keys><slot name="keys"></slot></template>
    </ConsoleStatusBar>
    <slot name="overlay"></slot>
  </div>
</template>
