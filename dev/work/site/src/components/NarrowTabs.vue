<script setup lang="ts">
// Hidden by the stylesheet while the window is wide.
import { hasLawInDoubt } from '../stores/shellData'
import { hrefOf } from '../stores/placeState'
import { place } from '../stores/placeState'

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}
</script>

<template>
  <nav class="ntabs" aria-label="Places">
    <a :class="tabClass(place === 'front')" :href="hrefOf('front')">Front page</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <a :class="tabClass(place === 'reports')" :href="hrefOf('reports')">Reports</a>
  </nav>
</template>
