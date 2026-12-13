<script setup lang="ts">
import { CHIPS } from '../stores/lawState'
import { activeChip } from '../stores/lawState'
import { chipCounts } from '../stores/lawState'
import { selectNextChip } from '../stores/lawState'
import { openLawForm } from '../stores/lawFormState'
import { paneForm } from '../stores/lawFormState'
import { setChip } from '../stores/lawState'
import { useKeys } from '../composables/useKeys'

/** The chips of Laws and the button that makes a law: `m` does the same. */
useKeys('list', { nextChip: selectNextChip })
useKeys('selectedThing', {
  makeLaw: () => {
    if (paneForm.value) {
      return false
    }
    openLawForm('make')
    return true
  },
})
</script>

<template>
  <div class="tools">
    <button
      v-for="each in CHIPS"
      :key="each.id"
      type="button"
      :class="['chip', { on: activeChip === each.id }]"
      :aria-pressed="activeChip === each.id"
      @click="setChip(each.id)">
      {{ each.label }} <span class="mono c-idle">{{ chipCounts.get(each.id) ?? 0 }}</span>
    </button>
    <span class="grow"></span>
    <button class="btn" type="button" :disabled="Boolean(paneForm)" @click="openLawForm('make')">
      Make a law <span class="kbd">m</span>
    </button>
  </div>
</template>
