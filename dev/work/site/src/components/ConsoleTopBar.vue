<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { hasLawInDoubt } from '../stores/shellData'
import { hrefOf } from '../stores/placeState'
import { openPalette } from '../stores/paletteState'
import { shell } from '../stores/shellData'
import { showOverlay } from '../stores/placeState'

defineProps<{ place: string }>()

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}
</script>

<template>
  <nav class="top" aria-label="Site">
    <span class="mark" aria-hidden="true">w</span>
    <span class="h2">Work</span>
    <span class="mono repo">{{ shell?.repoName }}</span>
    <a :class="tabClass(place === 'front')" :href="hrefOf('front')">Front page</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <a :class="tabClass(place === 'reports')" :href="hrefOf('reports')">Reports</a>
    <span class="grow"></span>
    <button class="btn search" type="button" aria-keyshortcuts="Control+K" @click="openPalette()">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true">
        <circle cx="11" cy="11" r="7"></circle>
        <path d="m20 20-3.5-3.5"></path>
      </svg>
      <span class="grow">Search or do</span>
      <KeyCap scope="everywhere" action="search" />
    </button>
    <button class="btn gh keys" type="button" aria-label="Keys" aria-keyshortcuts="?" @click="showOverlay('keys')">
      <KeyCap scope="everywhere" action="keys" />
    </button>
  </nav>
</template>
