<script setup lang="ts">
import { addressOfReference } from '../utils/references'
import { computed } from 'vue'
import { goToAddress } from '../stores/placeState'
import { safeHtml } from '../utils/paperHtml'

// The one place the site sets markup. The server makes the HTML from Markdown
// with raw HTML off, so none of the text's own is in it; it is then cut down to
// what Markdown makes (no script, no style, no image: its alt text); and the
// page's Content-Security-Policy allows no inline script and none from
// elsewhere, so a script could not run in any case. A click never leaves the
// site: a name goes to its place, a link to the web opens in a new tab with no
// way back, any other link does nothing.
const props = defineProps<{
  html: string
  /** Set in a line of text, as a title in a row. */
  inline?: boolean
}>()

const safe = computed(() => {
  return safeHtml(props.html)
})

function follow(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link) {
    return
  }
  event.preventDefault()
  const address = addressOfReference(link.getAttribute('data-ref') ?? '')
  if (address !== undefined) {
    goToAddress(address)
  } else if (link.target === '_blank' && link.href) {
    window.open(link.href, '_blank', 'noopener,noreferrer')
  }
}
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- see the comment above: server-made, then cleaned -->
  <span v-if="inline" class="md-inline" @click="follow" v-html="safe" />
  <!-- eslint-disable-next-line vue/no-v-html -- as above -->
  <div v-else class="paper" @click="follow" v-html="safe" />
</template>
