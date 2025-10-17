<template>
  <div>
    <UButton
      class="text-sm flex justify-center uppercase text-center items-center font-semibold cursor-pointer px-0 py-0 text-blue-600 bg-transparent hover:bg-transparent active:bg-transparent"
      @click="$emit('toggle')"
    >
      {{ props.show ? $t('hideSmallBalances') : $t('showSmallBalances') }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
import { defineProps } from 'vue';
const props = defineProps<{ show: boolean }>()
defineEmits<{ (e: 'toggle'): void }>()
</script>
