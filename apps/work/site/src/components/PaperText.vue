<script setup lang="ts">
import { computed } from 'vue'
import { goTo } from '../stores/placeState'
import { goToWorkOrTask } from '../stores/placeState'
import { placeOfReference } from '../utils/references'
import { safeHtml } from '../utils/paperHtml'

/**
 * A paper, drawn: the one `v-html` of the console. The HTML is made by the server from the paper's Markdown by
 * markdown-it with `html: false`, so no HTML of the paper's own is in it, and `safeHtml` keeps only what Markdown
 * makes (no script, no style, no image: its alt text). The page's Content-Security-Policy allows no inline script
 * and none from elsewhere, so a script could not run in any case. A click never leaves the console: a name goes to
 * its place, a link to the web opens in a new tab with no way back, any other link does nothing.
 */
const props = defineProps<{ html: string }>()

const safe = computed(() => {
  return safeHtml(props.html)
})

function follow(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link) {
    return
  }
  event.preventDefault()
  const target = placeOfReference(link.getAttribute('data-ref') ?? '')
  if (target && 'workOrTask' in target) {
    goToWorkOrTask(target.workOrTask)
  } else if (target) {
    goTo(target.place, target.name)
  } else if (link.target === '_blank' && link.href) {
    window.open(link.href, '_blank', 'noopener,noreferrer')
  }
}
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- see the comment above: server-made, then cleaned -->
  <div class="paper" @click="follow" v-html="safe"></div>
</template>
