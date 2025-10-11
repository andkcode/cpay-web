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
import { useAuthApi } from '~/composables/useAuthApi'
import defaultAvatar from '../public/avatar/default-avatar.png'

const { telegramUser, detectTelegramUser, issueSecureJwt, isAuthenticated } = useAuthApi()

// ✅ computed for fallback avatar/name
const avatar = computed(() => telegramUser.value?.photo_url || defaultAvatar)
const displayName = computed(() => telegramUser.value?.first_name || telegramUser.value?.username || 'User')

// ✅ onMounted — detect once if not already loaded
onMounted(async () => {
  if (!telegramUser.value) {
    await detectTelegramUser()
  }

  if (!isAuthenticated.value) {
    await issueSecureJwt().catch(err => console.warn('JWT issue failed:', err))
  }

  console.log('Loaded user:', telegramUser.value)
})
</script>
