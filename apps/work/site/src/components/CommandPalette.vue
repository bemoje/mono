<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import { NARROW_WORDS } from '../stores/paletteState'
import type { PaletteItem } from '../utils/paletteItems'
import { QUERY_MOST } from '../stores/paletteState'
import { choose } from '../stores/paletteState'
import { current } from '../stores/paletteState'
import { groups } from '../stores/paletteState'
import { hasNothingToGoTo } from '../stores/paletteState'
import { move } from '../stores/paletteState'
import { narrow } from '../stores/paletteState'
import { narrowNext } from '../stores/paletteState'
import { nextNarrowWords } from '../stores/paletteState'
import { nextTick } from 'vue'
import { partsOf } from '../utils/paletteRank'
import { phrase } from '../stores/paletteState'
import { query } from '../stores/paletteState'
import { run } from '../stores/paletteState'
import { runCurrent } from '../stores/paletteState'
import { status } from '../stores/paletteState'
import { useKeys } from '../composables/useKeys'
import { watch } from 'vue'
import { words } from '../stores/paletteState'

/**
 * Search or do (Ctrl K), in the console's dialog: one box over any place. The field keeps the focus, and the keys
 * work from it: the arrows choose, Enter goes or does, Tab narrows the kind, Esc closes. The list is a listbox the
 * field owns (`aria-activedescendant`); a result is drawn as text with its matched part in bold, never as markup.
 */
const emit = defineEmits<{ close: [] }>()

function idOf(id: string): string {
  return `pal-${encodeURIComponent(id)}`
}

/** What is marked in an item: the words of the query, but in what the server found, the whole phrase it looked for. */
function needlesOf(one: PaletteItem): readonly string[] {
  return one.kind === 'paper' || one.kind === 'file' ? [phrase.value] : words.value
}

useKeys('overlay', {
  next: () => {
    return move(1)
  },
  previous: () => {
    return move(-1)
  },
  open: runCurrent,
  narrow: narrowNext,
})

watch(
  () => {
    return current.value?.id
  },
  async (id) => {
    await nextTick()
    document.getElementById(idOf(id ?? ''))?.scrollIntoView({ block: 'nearest' })
  }
)
</script>

<template>
  <ConsoleDialog class="pal" labelled-by="pal-title" @close="emit('close')">
    <span id="pal-title" hidden>Search or do</span>
    <div class="row pal-head">
      <svg
        class="pal-icon"
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true">
        <circle cx="11" cy="11" r="7"></circle>
        <path d="m20 20-3.5-3.5"></path>
      </svg>
      <input
        v-model="query"
        class="pal-in"
        type="text"
        role="combobox"
        aria-label="Search or do"
        aria-autocomplete="list"
        aria-expanded="true"
        aria-controls="pal-list"
        :aria-activedescendant="current ? idOf(current.id) : undefined"
        autofocus
        autocomplete="off"
        spellcheck="false"
        :maxlength="QUERY_MOST" />
      <span v-if="narrow" class="pill p-idle">only {{ NARROW_WORDS[narrow] }}</span>
      <span class="kbd">Esc</span>
    </div>
    <p v-if="hasNothingToGoTo" class="meta pal-none">Nothing to go to for this.</p>
    <div id="pal-list" class="col pal-list" role="listbox" aria-label="Results">
      <div v-for="group in groups" :key="group.title" role="group" :aria-label="group.title">
        <p class="lbl pal-lbl" aria-hidden="true">{{ group.title }}</p>
        <div
          v-for="one in group.items"
          :id="idOf(one.id)"
          :key="one.id"
          :class="['pal-it', { on: current?.id === one.id }]"
          role="option"
          :aria-selected="current?.id === one.id"
          @mousedown.prevent
          @mousemove="choose(one)"
          @click="run(one)">
          <span class="k">{{ one.label }}</span>
          <span class="cut">
            <template v-if="one.lead">{{ one.lead }}</template>
            <span :class="{ mono: one.kind === 'file' }">
              <template v-for="(part, at) in partsOf(one.text, needlesOf(one))" :key="at">
                <b v-if="part.isMatch">{{ part.text }}</b>
                <template v-else>{{ part.text }}</template>
              </template>
            </span>
            {{ ' ' }}
            <span v-if="one.note" class="meta">{{ one.note }}</span>
          </span>
          <span v-if="current?.id === one.id" class="kbd">Enter</span>
          <span v-else></span>
        </div>
      </div>
    </div>
    <div class="row pal-foot">
      <span><span class="kbd">↑</span> <span class="kbd">↓</span> move</span>
      <span><span class="kbd">Enter</span> go or do</span>
      <span><span class="kbd">Tab</span> {{ nextNarrowWords }}</span>
      <span class="grow"></span>
      <span class="meta" role="status">{{ status }}</span>
    </div>
  </ConsoleDialog>
</template>
