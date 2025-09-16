<template>
  <header class="header w-full flex items-center justify-center">
    <UButton 
      class="h-full cursor-pointer px-0 py-1 text-white flex flex-row items-center justify-center rounded-full bg-[#151515] hover:bg-blue-600 active:bg-blue-600 transition-colors duration-200 ease-in-out" 
      to="/usermenu"
    >
      <UAvatar 
        size="xs" 
        class="ml-[0.2rem]" 
        :src="avatarUrl"
        alt="User avatar"
        loading="lazy"
      />
      
      <p class="text-sm font-semibold flex text-center px-2 mr-1">
        {{ userInfo.firstName || userInfo.username || 'User' }}
      </p>
    </UButton>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useTelegramAvatar } from '~/composables/useTelegramAvatar'

// Типы Telegram пользователя
interface TelegramUser {
  username: string
  firstName: string
  lastName: string
  photoUrl: string
  id: number | null
}

// ref для хранения информации о пользователе
const userInfo = ref<TelegramUser>({
  username: '',
  firstName: '',
  lastName: '',
  photoUrl: '',
  id: null
})

// composable для аватара через Netlify
const { avatarUrl, initFromWebApp } = useTelegramAvatar()

onMounted(() => {
  const tg = window.Telegram?.WebApp
  if (tg) {
    userInfo.value = {
      username: tg.initDataUnsafe?.user?.username || '',
      firstName: tg.initDataUnsafe?.user?.first_name || '',
      lastName: tg.initDataUnsafe?.user?.last_name || '',
      photoUrl: tg.initDataUnsafe?.user?.photo_url || '',
      id: tg.initDataUnsafe?.user?.id || null
    }

    // автоматически инициализируем avatarUrl
    initFromWebApp()
  }
})
</script>
