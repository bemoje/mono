<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { computed } from 'vue'
import { hasLawInDoubt } from '../stores/siteData'
import { hasNews } from '../stores/lookedState'
import { hrefOf } from '../stores/placeState'
import { needsYouCount } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { openPalette } from '../stores/paletteState'
import { pieceMarkNow } from '../utils/pieceLook'
import { pieceNameOf } from '../utils/pieceNames'
import { showOverlay } from '../stores/placeState'
import { siteFacts } from '../stores/siteData'

/** Where the owner is: `inbox`, `activity`, `laws` or a piece as `w-12`. */
const props = defineProps<{ place: string }>()

/** The open pieces with news since the owner looked, and the one in view; the Pieces group of the Inbox lists all. */
const tabbedPieces = computed(() => {
  return (siteFacts.value?.pieces ?? []).flatMap((piece) => {
    const name = pieceNameOf(piece)
    const isTabbed = !piece.closed && (hasNews(piece) || name === props.place)
    return isTabbed ? [{ piece, name, look: pieceMarkNow(piece, siteFacts.value, nowMs.value) }] : []
  })
})

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}
</script>

<template>
  <nav class="top" aria-label="Site">
    <span class="mark" aria-hidden="true">w</span>
    <span class="h2">Work</span>
    <span class="mono repo">{{ siteFacts?.repoName }}</span>
    <a :class="tabClass(place === 'inbox')" :href="hrefOf('inbox')">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass(place === 'activity')" :href="hrefOf('activity')">Activity</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <template v-if="tabbedPieces.length">
      <span class="vsep" aria-hidden="true"></span>
      <div class="pieces">
        <a
          v-for="tab in tabbedPieces"
          :key="tab.piece.handle"
          :class="tabClass(tab.name === place)"
          :href="hrefOf(tab.name)"
          :title="tab.piece.title">
          <span :class="[tab.look.mark, tab.look.toneClass]"></span>
          <span class="mono">{{ tab.name }}</span>
        </a>
      </div>
    </template>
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
