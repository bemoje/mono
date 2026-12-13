<script setup lang="ts">
import type { SitePiece } from '../../../src/server/siteFacts'
import { computed } from 'vue'
import { hasLawInDoubt } from '../stores/siteData'
import { hasNews } from '../stores/lookedState'
import { needsYouCount } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { openPalette } from '../stores/paletteState'
import { overlay } from '../stores/placeState'
import { pieceMark } from '../utils/pieceLook'
import { pieceAgentState } from '../utils/pieceLook'
import { siteFacts } from '../stores/siteData'

/** Where the owner is: `inbox`, `activity`, `laws` or a piece as `w-12`. */
const props = defineProps<{ place: string }>()

/** The open pieces with news since the owner looked, and the one in view; the Pieces group of the Inbox lists all. */
const openPieces = computed(() => {
  return (siteFacts.value?.pieces ?? []).filter((piece) => {
    return !piece.closed && (hasNews(piece) || nameOf(piece) === props.place)
  })
})

function markOf(piece: SitePiece): { mark: string; toneClass: string } {
  return pieceMark(siteFacts.value ? pieceAgentState(piece, siteFacts.value, nowMs.value) : 'idle')
}

/** A piece is named by its number: `w-12`. */
function nameOf(piece: SitePiece): string {
  return `w-${piece.number}`
}

function showKeys(): void {
  overlay.value = 'keys'
}

function tabClass(place: string): string {
  return props.place === place ? 'tab on' : 'tab'
}
</script>

<template>
  <nav class="top" aria-label="Site">
    <span class="mark" aria-hidden="true">w</span>
    <span class="h2">Work</span>
    <span class="mono repo">{{ siteFacts?.repoName }}</span>
    <a :class="tabClass('inbox')" href="#/inbox">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass('activity')" href="#/activity">Activity</a>
    <a :class="tabClass('laws')" href="#/laws">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <template v-if="openPieces.length">
      <span class="vsep" aria-hidden="true"></span>
      <div class="pieces">
        <a
          v-for="piece in openPieces"
          :key="piece.handle"
          :class="tabClass(nameOf(piece))"
          :href="`#/${nameOf(piece)}`"
          :title="piece.title">
          <span :class="[markOf(piece).mark, markOf(piece).toneClass]"></span>
          <span class="mono">{{ nameOf(piece) }}</span>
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
      <span class="kbd">Ctrl K</span>
    </button>
    <button class="btn gh keys" type="button" aria-label="Keys" aria-keyshortcuts="?" @click="showKeys">
      <span class="kbd">?</span>
    </button>
  </nav>
</template>
