<template>
  <header class="header w-full flex items-center justify-center mt-2">
    <UButton
      class="cursor-pointer px-1 py-1 flex flex-row items-center justify-center rounded-full hover:text-white active:text-white bg-[#272727] hover:bg-blue-600 active:bg-blue-600 transition-colors duration-200 ease-in-out"
      to="/menu"
    >
      <img
        class="rounded-full w-6 h-6 object-cover"
        :src="avatar"
        alt="User avatar"
        loading="lazy"
      />
      <p class="text-sm font-semibold flex text-center mx-1 pr-1 text-[#8a8a8a]">
        {{ displayName }}
      </p>
    </UButton>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '~/stores/useAuthStore'
import defaultAvatar from '../public/avatar/default-avatar.png'

// Access store directly - no double ref issues
const authStore = useAuthStore()

// Safe computed properties with null checks
const avatar = computed(() => {
  return authStore.telegramUser?.photo_url || defaultAvatar
})

const displayName = computed(() => {
  if (!authStore.telegramUser) return 'User'
  return authStore.telegramUser.first_name || 
         authStore.telegramUser.username || 
         'User'
})
</script>