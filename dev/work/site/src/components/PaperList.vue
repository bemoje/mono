<script setup lang="ts">
import type { SitePaper } from '../../../src/server/siteTypes'
import { hrefOf } from '../stores/placeState'

defineProps<{
  papers: readonly SitePaper[]
  /** The short name of the work they are of. */
  workName: string
  /** The one that is open. */
  openPath?: string
}>()

const KILOBYTE = 1024

function sizeText(bytes: number | undefined): string {
  if (bytes === undefined) {
    return ''
  }
  return bytes < KILOBYTE ? `${bytes} B` : `${Math.round(bytes / KILOBYTE)} KB`
}
</script>

<template>
  <section class="sec">
    <h2 class="lbl">Papers</h2>
    <div class="card files-card">
      <p v-for="paper in papers" :key="paper.path">
        <a
          :class="['mono', { strong: paper.path === openPath }]"
          :href="hrefOf('work', workName, paper.name)"
          :aria-current="paper.path === openPath"
          >{{ paper.name }}</a
        >
        {{ ' ' }}
        <span class="meta">{{ paper.unreadable ?? sizeText(paper.bytes) }}</span>
      </p>
      <p v-if="!papers.length" class="meta">No paper.</p>
    </div>
  </section>
</template>
