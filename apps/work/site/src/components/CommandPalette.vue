<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import { NARROWING_WORDS } from '../stores/paletteState'
import type { PaletteItem } from '../utils/paletteItems'
import { QUERY_MAX_LENGTH } from '../stores/paletteState'
import { chooseItem } from '../stores/paletteState'
import { chosenItem } from '../stores/paletteState'
import { paletteGroups } from '../stores/paletteState'
import { hasNothingToGoTo } from '../stores/paletteState'
import { moveChoice } from '../stores/paletteState'
import { paletteNarrowing } from '../stores/paletteState'
import { narrowToNextKind } from '../stores/paletteState'
import { nextNarrowingWords } from '../stores/paletteState'
import { nextTick } from 'vue'
import { markedParts } from '../utils/paletteRank'
import { markedPhrase } from '../stores/paletteState'
import { paletteQuery } from '../stores/paletteState'
import { runItem } from '../stores/paletteState'
import { runChosenItem } from '../stores/paletteState'
import { footerStatus } from '../stores/paletteState'
import { useKeys } from '../composables/useKeys'
import { watch } from 'vue'
import { markedWords } from '../stores/paletteState'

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
  return one.kind === 'paper' || one.kind === 'file' ? [markedPhrase.value] : markedWords.value
}

useKeys('overlay', {
  next: () => {
    return moveChoice(1)
  },
  previous: () => {
    return moveChoice(-1)
  },
  open: runChosenItem,
  narrow: narrowToNextKind,
})

watch(
  () => {
    return chosenItem.value?.id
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
        v-model="paletteQuery"
        class="pal-in"
        type="text"
        role="combobox"
        aria-label="Search or do"
        aria-autocomplete="list"
        aria-expanded="true"
        aria-controls="pal-list"
        :aria-activedescendant="chosenItem ? idOf(chosenItem.id) : undefined"
        autofocus
        autocomplete="off"
        spellcheck="false"
        :maxlength="QUERY_MAX_LENGTH" />
      <span v-if="paletteNarrowing" class="pill p-idle">only {{ NARROWING_WORDS[paletteNarrowing] }}</span>
      <span class="kbd">Esc</span>
    </div>
    <p v-if="hasNothingToGoTo" class="meta pal-none">Nothing to go to for this.</p>
    <div id="pal-list" class="col pal-list" role="listbox" aria-label="Results">
      <div v-for="group in paletteGroups" :key="group.title" role="group" :aria-label="group.title">
        <p class="lbl pal-lbl" aria-hidden="true">{{ group.title }}</p>
        <div
          v-for="one in group.items"
          :id="idOf(one.id)"
          :key="one.id"
          :class="['pal-it', { on: chosenItem?.id === one.id }]"
          role="option"
          :aria-selected="chosenItem?.id === one.id"
          @mousedown.prevent
          @mousemove="chooseItem(one)"
          @click="runItem(one)">
          <span class="k">{{ one.label }}</span>
          <span class="cut">
            <template v-if="one.lead">{{ one.lead }}</template>
            <span :class="{ mono: one.kind === 'file' }">
              <template v-for="(part, at) in markedParts(one.text, needlesOf(one))" :key="at">
                <b v-if="part.isMatch">{{ part.text }}</b>
                <template v-else>{{ part.text }}</template>
              </template>
            </span>
            {{ ' ' }}
            <span v-if="one.note" class="meta">{{ one.note }}</span>
          </span>
          <span v-if="chosenItem?.id === one.id" class="kbd">Enter</span>
          <span v-else></span>
        </div>
      </div>
    </div>
    <div class="row pal-foot">
      <span><span class="kbd">↑</span> <span class="kbd">↓</span> move</span>
      <span><span class="kbd">Enter</span> go or do</span>
      <span><span class="kbd">Tab</span> {{ nextNarrowingWords }}</span>
      <span class="grow"></span>
      <span class="meta" role="status">{{ footerStatus }}</span>
    </div>
  </ConsoleDialog>
</template>
