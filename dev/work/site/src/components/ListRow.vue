<script setup lang="ts">
import { computed } from 'vue'
import { rowElementId } from '../utils/focusList'

// The row reads the selection itself, so that moving it redraws the two rows
// that change and not the whole list: a week of Activity is some hundreds of
// rows.
const props = defineProps<{ name: string; isDim: boolean; selectedRowName: () => string | undefined }>()
const emit = defineEmits<{ select: [name: string] }>()

const isSelected = computed(() => {
  return props.selectedRowName() === props.name
})
</script>

<template>
  <tr
    :id="rowElementId(name)"
    role="option"
    :aria-selected="isSelected"
    :class="{ sel: isSelected, dim: isDim }"
    @click="emit('select', name)">
    <slot></slot>
  </tr>
</template>
