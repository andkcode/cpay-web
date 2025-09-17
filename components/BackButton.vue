<template>
    <!-- Back Button Header -->
      <UButton
        class="absolute top-2 text-center left-2 text-sm cursor-pointer items-center px-0 py-0 bg-transparent hover:bg-transparent active:bg-transparent text-gray-400 hover:text-white transition-colors"
        :to="path"
      >
        <UIcon name="material-symbols:close-rounded" class="text-[1.5rem]"  />
      </UButton>
</template>
<script setup lang="ts">

defineProps({
  path: {
    type: String,
    default: '/'
  }
})
</script>