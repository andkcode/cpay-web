<template>
  <div>
    <UButton
      class="text-base font-bold leading-[1.2] tracking-[-0.02em] cursor-pointer px-0 py-0 mb-4 text-blue-600 bg-transparent hover:bg-transparent active:bg-transparent"
      @click="$emit('toggle')"
    >
      {{ show ? 'Show Small Balances' : 'Hide Small Balances' }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ show: boolean }>()
defineEmits<{ (e: 'toggle'): void }>()
</script>
