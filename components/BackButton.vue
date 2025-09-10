<template>
      <div class="flex flex-col cursor-pointer mx-auto items-center justify-center w-full max-w-md p-4">
    <!-- Back Button Header -->
    <div class="w-full flex items-center mb-4">
      <button 
        @click="$router.back()" 
        class="flex items-center text-gray-400 hover:text-white transition-colors"
      >
        <UIcon name="heroicons:arrow-left" class="text-[1.5rem]" />
        <span class="ml-2">Back</span>
      </button>
    </div>
    </div>
</template>
<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>