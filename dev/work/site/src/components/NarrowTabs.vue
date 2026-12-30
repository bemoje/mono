<script setup lang="ts">
// Hidden by the stylesheet while the window is wide.
import { hasLawInDoubt } from '../stores/siteData'
import { hrefOf } from '../stores/placeState'
import { needsYouCount } from '../stores/siteData'
import { openTaskCount } from '../stores/siteData'
import { openWorkCount } from '../stores/siteData'
import { place } from '../stores/placeState'

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}
</script>

<template>
  <nav class="ntabs" aria-label="Places">
    <a :class="tabClass(place === 'inbox')" :href="hrefOf('inbox')">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass(place === 'tasks')" :href="hrefOf('tasks')">
      Tasks<span v-if="openTaskCount" class="n">{{ openTaskCount }}</span>
    </a>
    <a :class="tabClass(place === 'works')" :href="hrefOf('works')">
      Works<span v-if="openWorkCount" class="n">{{ openWorkCount }}</span>
    </a>
    <a :class="tabClass(place === 'activity')" :href="hrefOf('activity')">Activity</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <a :class="tabClass(place === 'reports')" :href="hrefOf('reports')">Reports</a>
  </nav>
</template>
