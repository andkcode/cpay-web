<template>
    <!-- Back Button Header -->
      <UButton
        @click="$router.back()" 
        class="absolute top-2 text-center left-16 text-sm cursor-pointer items-center px-0 py-0 bg-transparent hover:bg-transparent active:bg-transparent text-gray-400 hover:text-white transition-colors"
      >
        <UIcon name="heroicons:arrow-left"  />
        <p class="ml-2 text-sm flex items-center justify-center text-center">Back</p>
      </UButton>
</template>
<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>