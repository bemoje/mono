<script setup lang="ts">
import type { SitePiece } from '../../../src/server/siteFacts'
import { computed } from 'vue'
import { hasLawInDoubt } from '../stores/siteData'
import { needsYouCount } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { pieceMark } from '../utils/pieceLook'
import { pieceAgentState } from '../utils/pieceLook'
import { place } from '../stores/placeState'
import { ref } from 'vue'
import { siteFacts } from '../stores/siteData'
import { watch } from 'vue'

/**
 * The tabs of a narrow window: Inbox, Activity, Laws, and Pieces, which lists the open pieces the wide top bar
 * shows as tabs. Hidden by the stylesheet while the window is wide.
 */
const isListed = ref(false)

const isInPiece = computed(() => {
  return place.value.startsWith('w-')
})

const openPieces = computed(() => {
  return (siteFacts.value?.pieces ?? []).filter((piece) => {
    return !piece.closed
  })
})

function markOf(piece: SitePiece): { mark: string; toneClass: string } {
  return pieceMark(siteFacts.value ? pieceAgentState(piece, siteFacts.value, nowMs.value) : 'idle')
}

function tabClass(on: boolean): string {
  return on ? 'tab on' : 'tab'
}

watch(place, () => {
  isListed.value = false
})
</script>

<template>
  <nav class="ntabs" aria-label="Places">
    <a :class="tabClass(place === 'inbox')" href="#/inbox">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass(place === 'activity')" href="#/activity">Activity</a>
    <a :class="tabClass(place === 'laws')" href="#/laws">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <button
      :class="tabClass(isInPiece || isListed)"
      type="button"
      aria-controls="narrow-pieces"
      :aria-expanded="isListed"
      @click="isListed = !isListed">
      Pieces
    </button>
  </nav>
  <ul v-if="isListed" id="narrow-pieces" class="npieces" @click="isListed = false">
    <li v-for="piece in openPieces" :key="piece.handle">
      <a :class="tabClass(place === `w-${piece.number}`)" :href="`#/w-${piece.number}`">
        <span :class="[markOf(piece).mark, markOf(piece).toneClass]"></span>
        <span class="mono">w-{{ piece.number }}</span>
        <span class="cut">{{ piece.title }}</span>
      </a>
    </li>
    <li v-if="openPieces.length === 0" class="meta">No piece is open.</li>
  </ul>
</template>
