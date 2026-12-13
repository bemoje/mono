<script setup lang="ts">
import ConsoleStatusBar from './ConsoleStatusBar.vue'
import ConsoleTopBar from './ConsoleTopBar.vue'
import NarrowPaneBar from './NarrowPaneBar.vue'
import NarrowTabs from './NarrowTabs.vue'
import { computed } from 'vue'
import { openPane } from '../stores/narrowState'
import { paneOpen } from '../stores/narrowState'
import { reset } from '../stores/placeState'
import { rowIdOf } from '../stores/placeState'
import { selected } from '../stores/placeState'
import { useKeys } from '../composables/useKeys'
import { usePaneWidth } from '../composables/usePaneWidth'
import { useTemplateRef } from 'vue'

/**
 * The frame of every place: the top bar, a list and a pane, the status bar. The places fill `head` (a piece's),
 * `tools`, `list`, `pane` and `keys`; an overlay goes in `overlay`. The list's rows are one stop of Tab, a
 * listbox: a row is an `option` with the id `rowIdOf` gives its name and `aria-selected`, and the selected one is
 * the active descendant. In a narrow window the list and the pane are screens of their own: a row chosen by touch or
 * Enter, and the head's buttons, show the pane.
 */
defineProps<{ place: string }>()

const rows = useTemplateRef<HTMLElement>('rows')
const body = useTemplateRef<HTMLElement>('body')
const splitter = useTemplateRef<HTMLElement>('splitter')
const {
  style,
  dragging,
  width,
  min,
  max,
  begin,
  move,
  end,
  reset: resetWidth,
} = usePaneWidth(
  () => {
    return body.value
  },
  () => {
    return splitter.value
  }
)

const activeRow = computed(() => {
  return selected.value ? rowIdOf(selected.value) : undefined
})

/** A row (an option) of the list was touched, or a button of the head pressed. */
function openPaneOf(event: Event): void {
  const target = event.target instanceof Element ? event.target : undefined
  if (target?.closest('[role="option"], button')) {
    openPane()
  }
}

function focusList(): void {
  rows.value?.focus({ preventScroll: true })
}

/** Esc with the focus anywhere but the list, the pane's or a field's, brings it back to the list. */
function close(): boolean {
  const focused = document.activeElement
  if (!focused || focused === document.body || focused === rows.value) {
    return false
  }
  focusList()
  return true
}

useKeys('everywhere', {
  close,
  reset: () => {
    reset()
    focusList()
  },
})
</script>

<template>
  <div :class="['app', 'frame', { 'pane-open': paneOpen }]">
    <ConsoleTopBar :place="place" />
    <NarrowTabs />
    <div class="head" @click="openPaneOf"><slot name="head"></slot></div>
    <div ref="body" class="body" :class="{ dragging }" :style="style">
      <section class="list" aria-label="List">
        <slot name="tools"></slot>
        <div
          ref="rows"
          class="rows"
          role="listbox"
          tabindex="0"
          :aria-label="`The rows of ${place}`"
          :aria-activedescendant="activeRow"
          @click="openPaneOf"
          @keydown.enter.self="openPane">
          <slot name="list"></slot>
        </div>
      </section>
      <aside class="pane" aria-label="Pane">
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
        :aria-valuenow="Math.round(width)"
        :aria-valuemin="min"
        :aria-valuemax="Math.round(max)"
        @pointerdown="begin"
        @pointermove="move"
        @pointerup="end"
        @pointercancel="end"
        @lostpointercapture="end"
        @dblclick="resetWidth"></div>
    </div>
    <ConsoleStatusBar>
      <template #keys><slot name="keys"></slot></template>
    </ConsoleStatusBar>
    <slot name="overlay"></slot>
  </div>
</template>
