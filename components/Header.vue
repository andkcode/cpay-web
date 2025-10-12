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
import { computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useAuthApi } from '@/composables/useAuthApi'
import defaultAvatar from '../public/avatar/default-avatar.png'

const auth = useAuthStore()
const authApi = useAuthApi()

// Detect Telegram user on mount
onMounted(async () => {
  try {
    await authApi.detectTelegramUser()
  } catch (err) {
    console.warn('No Telegram user detected:', err)
  }
})

// Reactive display name
const displayName = computed(() => {
  if (!auth.user) return 'User'
  return auth.user.first_name || auth.user.username || 'User'
})

// Reactive avatar
const avatar = computed(() => {
  // If Telegram user has photoUrl, use it; otherwise fallback to default
  return (auth.user as any)?.photo_url || defaultAvatar
})
</script>
