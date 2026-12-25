<script setup lang="ts" generic="Scope extends KeyScope">
import type { ActionOf } from '../utils/keyTable'
import type { KeyScope } from '../utils/keyTable'
import { computed } from 'vue'
import { keyCapsOf } from '../utils/keyLabels'

/** The key of an action, as the table of keys holds it: a cap, or a cap for each step of a sequence (`g` `i`). */
const props = defineProps<{ scope: Scope; action: ActionOf<Scope> }>()

const caps = computed(() => {
  return keyCapsOf(props.scope, props.action)
})
</script>

<template>
  <span v-if="caps.length === 1" class="kbd">{{ caps[0] }}</span>
  <template v-else>
    <template v-for="(cap, at) in caps" :key="at"
      >{{ at ? ' ' : '' }}<span class="kbd">{{ cap }}</span></template
    >
  </template>
</template>
