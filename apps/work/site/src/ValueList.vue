<script setup lang="ts">
import type { SiteRow } from '../../src/page/statusPage'
import type { SiteValue } from '../../src/page/statusPage'
import { age } from './ages'
import { commitUrl } from './links'
import { committedCount } from './liveValues'
import { computed } from 'vue'
import { copyText } from './links'
import { data } from './siteState'
import { fileUrl } from './links'
import { jumpTo } from './viewState'
import { now } from './siteState'
import { openDialog } from './viewState'
import { ref } from 'vue'
import { refOf } from './links'
import { sumOf } from './liveValues'
import { timeText } from './ages'

const COPIED_MS = 1500

const props = defineProps<{ values: readonly SiteValue[] | undefined; row: SiteRow }>()

/** Each value with what the live file says of its agent, when it is a live value. */
const items = computed(() => {
  return (props.values ?? []).map((value) => {
    return { value, live: 'live' in value ? data.value?.live[value.agent] : undefined }
  })
})

/** The folder whose path was just copied: its button says so for a moment. */
const copied = ref('')

async function copy(path: string): Promise<void> {
  await copyText(path)
  copied.value = path
  setTimeout(() => {
    copied.value = ''
  }, COPIED_MS)
}

function followRef(event: MouseEvent): void {
  const ref = refOf(event)
  if (ref) {
    event.preventDefault()
    event.stopPropagation()
    jumpTo(ref)
  }
}
</script>

<template>
  <template v-for="(item, index) in items" :key="index">
    <span v-if="'text' in item.value">{{ item.value.text }}</span>
    <span v-else-if="'dim' in item.value" class="dim">{{ item.value.dim }}</span>
    <!-- eslint-disable-next-line vue/no-v-html -- made on the server from Markdown with raw HTML off -->
    <span v-else-if="'html' in item.value" @click="followRef" v-html="item.value.html" />
    <span v-else-if="'time' in item.value"
      >{{ timeText(now, item.value.time, item.value.as)
      }}<span v-if="!item.value.as" class="dim">, {{ age(now, item.value.time) }} ago</span></span
    >
    <template v-else-if="'commit' in item.value">
      <a
        v-if="data && commitUrl(data, item.value.commit)"
        :href="commitUrl(data, item.value.commit)"
        target="_blank"
        rel="noopener"
        class="mono"
        @click.stop
        >{{ item.value.commit.slice(0, 8) }}</a
      >
      <code v-else>{{ item.value.commit.slice(0, 8) }}</code>
    </template>
    <a
      v-else-if="'file' in item.value && data"
      :href="fileUrl(data, item.value.file)"
      :title="`${item.value.file}: opens in VS Code`"
      @click.stop
      >{{ item.value.label || item.value.file }}</a
    >
    <span v-else-if="'folder' in item.value"
      ><span class="mono">{{ item.value.folder }}</span>
      <v-btn class="ml-1" size="x-small" variant="outlined" @click.stop="copy(item.value.folder)">{{
        copied === item.value.folder ? 'Copied' : 'Copy path'
      }}</v-btn></span
    >
    <a v-else-if="'ref' in item.value" href="#" @click.prevent.stop="jumpTo(item.value.ref)">{{
      item.value.label || item.value.ref
    }}</a>
    <span v-else-if="'code' in item.value" class="mono dim">{{ item.value.code }}</span>
    <span v-else-if="'state' in item.value" class="st" :class="`st-${item.value.tone}`">{{
      item.value.state
    }}</span>
    <a v-else-if="'dialog' in item.value" href="#" @click.prevent.stop="openDialog(row, item.value.dialog)">{{
      item.value.label
    }}</a>
    <template v-else-if="'live' in item.value && item.live">
      <span v-if="item.value.live === 'count'"
        >, <span :key="item.live.files.length" class="livenum">{{ item.live.files.length }}</span> files</span
      >
      <span v-else-if="item.value.live === 'sign'">, last sign {{ age(now, item.live.at) }} ago</span>
      <span v-else-if="item.value.live === 'now'">
        <template v-if="item.live.doing"
          >now: {{ item.live.doing.what
          }}<span class="dim"> for {{ age(now, item.live.doing.since) }}</span></template
        >
        <template v-else-if="item.live.did"
          >last: {{ item.live.did.what }}<span class="dim">, {{ age(now, item.live.did.at) }} ago</span></template
        >
      </span>
      <span v-else>
        <a href="#" @click.prevent.stop="openDialog(row, 'files')"
          ><span :key="item.live.files.length" class="livenum">{{ item.live.files.length }}</span> files changed</a
        >
        <span class="plus"> +{{ sumOf(item.live, 'plus') }}</span>
        <span class="minus">-{{ sumOf(item.live, 'minus') }}</span
        ><span class="dim"
          >, {{ committedCount(item.live) }} of them committed, {{ item.live.commits }} commits</span
        >
      </span>
    </template>
    {{ ' ' }}
  </template>
</template>
