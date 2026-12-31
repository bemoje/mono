<script setup lang="ts">
import ConsoleStatusBar from './ConsoleStatusBar.vue'
import ConsoleTopBar from './ConsoleTopBar.vue'
import KeyCap from './KeyCap.vue'
import NarrowTabs from './NarrowTabs.vue'
import type { Place } from '../stores/placeState'

// The front page and a work's page: one page that the window scrolls, under
// the top bar, over the status bar. Nothing of it takes the focus to scroll.
defineProps<{ place: Place }>()
</script>

<template>
  <div class="app page-frame">
    <ConsoleTopBar :place="place" />
    <NarrowTabs />
    <main class="page"><slot></slot></main>
    <ConsoleStatusBar>
      <template #keys>
        <template v-if="place === 'work'">
          <span
            ><KeyCap scope="work" action="spec" /> spec <KeyCap scope="work" action="design" /> design
            <KeyCap scope="work" action="plan" /> plan</span
          >
        </template>
        <span><KeyCap scope="everywhere" action="record" /> record</span>
        <span><KeyCap scope="everywhere" action="keys" /> all keys</span>
      </template>
    </ConsoleStatusBar>
    <slot name="overlay"></slot>
  </div>
</template>
