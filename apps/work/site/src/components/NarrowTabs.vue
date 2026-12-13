<script setup lang="ts">
/**
 * The tabs of a narrow window: Inbox, Activity, Laws, and Pieces, which lists the open pieces the wide top bar
 * shows as tabs. Hidden by the stylesheet while the window is wide.
 */
import { computed } from 'vue'
import { hasLawInDoubt } from '../stores/siteData'
import { hrefOf } from '../stores/placeState'
import { isPiecePlace } from '../utils/pieceNames'
import { needsYouCount } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { pieceMarkNow } from '../utils/pieceLook'
import { pieceNameOf } from '../utils/pieceNames'
import { place } from '../stores/placeState'
import { ref } from 'vue'
import { siteFacts } from '../stores/siteData'
import { watch } from 'vue'

const isPieceListOpen = ref(false)

const openPieces = computed(() => {
  return (siteFacts.value?.pieces ?? []).flatMap((piece) => {
    const look = pieceMarkNow(piece, siteFacts.value, nowMs.value)
    return piece.closed ? [] : [{ piece, name: pieceNameOf(piece), look }]
  })
})

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}

function togglePieceList(): void {
  isPieceListOpen.value = !isPieceListOpen.value
}

function closePieceList(): void {
  isPieceListOpen.value = false
}

watch(place, closePieceList)
</script>

<template>
  <nav class="ntabs" aria-label="Places">
    <a :class="tabClass(place === 'inbox')" :href="hrefOf('inbox')">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass(place === 'activity')" :href="hrefOf('activity')">Activity</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <button
      :class="tabClass(isPiecePlace(place) || isPieceListOpen)"
      type="button"
      aria-controls="narrow-pieces"
      :aria-expanded="isPieceListOpen"
      @click="togglePieceList">
      Pieces
    </button>
  </nav>
  <ul v-if="isPieceListOpen" id="narrow-pieces" class="npieces" @click="closePieceList">
    <li v-for="tab in openPieces" :key="tab.piece.handle">
      <a :class="tabClass(place === tab.name)" :href="hrefOf(tab.name)">
        <span :class="[tab.look.mark, tab.look.toneClass]"></span>
        <span class="mono">{{ tab.name }}</span>
        <span class="cut">{{ tab.piece.title }}</span>
      </a>
    </li>
    <li v-if="openPieces.length === 0" class="meta">No piece is open.</li>
  </ul>
</template>
