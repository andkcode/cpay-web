<template>
  <!-- Back Button Header -->
  <UButton
    class="self-start text-sm mb-4 px-5 rounded-full bg-gray-800 cursor-pointer hover:bg-transparent active:bg-transparent text-white hover:text-white transition-colors"
    @click="goBack"
  >
    <UIcon name="material-symbols:arrow-back-rounded" class="text-[1.5rem]" />
  </UButton>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const goBack = () => {
  router.back()
}
</script>
