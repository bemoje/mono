<script setup lang="ts">
import { CHIPS } from '../stores/lawState'
import ChipBar from './ChipBar.vue'
import KeyCap from './KeyCap.vue'
import { activeChip } from '../stores/lawState'
import { chipCounts } from '../stores/lawState'
import { openLawForm } from '../stores/lawFormState'
import { paneForm } from '../stores/lawFormState'
import { setChip } from '../stores/lawState'
import { useKeys } from '../composables/useKeys'

/** The chips of Laws and the button that makes a law: `m` does the same. */
function countClassOf(): string {
  return 'mono c-idle'
}

function openMakeForm(): boolean {
  if (paneForm.value) {
    return false
  }
  openLawForm('make')
  return true
}

useKeys('selectedThing', { makeLaw: openMakeForm })
</script>

<template>
  <div class="tools">
    <ChipBar
      :chips="CHIPS"
      :active="activeChip"
      :counts="chipCounts"
      :count-class-of="countClassOf"
      @choose="setChip" />
    <span class="grow"></span>
    <button class="btn" type="button" :disabled="Boolean(paneForm)" @click="openMakeForm">
      Make a law <KeyCap scope="selectedThing" action="makeLaw" />
    </button>
  </div>
</template>
