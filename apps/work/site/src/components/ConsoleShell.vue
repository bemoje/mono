<script setup lang="ts">
import ConsoleStatusBar from './ConsoleStatusBar.vue'
import ConsoleTopBar from './ConsoleTopBar.vue'

/** The frame of every place: the top bar, a list and a pane, the status bar. The places fill `list`, `pane` and `keys`. */
defineProps<{ place: string }>()
</script>

<template>
  <div class="app frame">
    <ConsoleTopBar :place="place" />
    <div class="body">
      <section class="list" aria-label="List">
        <slot name="list"></slot>
      </section>
      <aside class="pane" aria-label="Pane">
        <slot name="pane"></slot>
      </aside>
    </div>
    <ConsoleStatusBar>
      <template #keys><slot name="keys"></slot></template>
    </ConsoleStatusBar>
  </div>
</template>
