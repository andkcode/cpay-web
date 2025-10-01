<template>
  <header class="header w-full flex items-center justify-center">
    <UButton
      class="cursor-pointer px-0 py-1 flex flex-row items-center justify-center rounded-full hover:text-white active:text-white bg-[#272727] hover:bg-blue-600 active:bg-blue-600 transition-colors duration-200 ease-in-out"
      to="/menu"
    >
      <img
        class="ml-[0.2rem] rounded-full w-6 h-6 object-cover"
        :src="userInfo.photoUrl || avatar"
        alt="User avatar"
        loading="lazy"
      />

      <p
        class="text-sm font-semibold flex text-center px-1 mr-1 text-[#a1a1a1]"
      >
        {{ userInfo.firstName || userInfo.username || 'User' }}
      </p>
    </UButton>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useTelegramAvatar } from '../composables/useTelegramAvatar'

const avatar = ref(defaultAvatar)
import defaultAvatar from '../public/avatar/default-avatar.png'

interface TelegramUser {
  username: string
  firstName: string
  lastName: string
  photoUrl: string
  id: number | null
}

const userInfo = ref<TelegramUser>({
  username: '',
  firstName: '',
  lastName: '',
  photoUrl: '',
  id: null,
})

const { avatarUrl, initFromWebApp } = useTelegramAvatar()

onMounted(() => {
  const tg = window.Telegram?.WebApp
  if (tg?.initDataUnsafe?.user) {
    const user = tg.initDataUnsafe.user
    userInfo.value = {
      username: user.username || '',
      firstName: user.first_name || '',
      lastName: user.last_name || '',
      photoUrl: user.photo_url || '',
      id: user.id || null,
    }
    // Store user in localStorage
    localStorage.setItem('telegramUser', JSON.stringify(userInfo.value))
  } else {
    // Try to get user from localStorage
    const storedUser = localStorage.getItem('telegramUser')
    if (storedUser) {
      userInfo.value = JSON.parse(storedUser)
    }
  }

  console.log('User Info:', userInfo.value)
  console.log('Avatar URL:', avatarUrl.value)
  initFromWebApp()
})
</script>
