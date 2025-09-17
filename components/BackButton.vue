<template>
    <!-- Back Button Header -->
      <UButton
        @click="$router.back()" 
        class="absolute top-2 text-center left-2 text-sm cursor-pointer items-center px-0 py-0 bg-transparent hover:bg-transparent active:bg-transparent text-gray-400 hover:text-white transition-colors"
      >
        <UIcon name="material-symbols:close-rounded" class="text-[1.5rem]"  />
      </UButton>
</template>
<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>