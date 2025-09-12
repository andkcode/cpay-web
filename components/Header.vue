<template>
  <header class="header w-full flex items-center justify-center">
    <UButton 
      class="h-full cursor-pointer px-0 py-1 text-white flex flex-row items-center justify-center rounded-full bg-[#151515] hover:bg-blue-600 active:bg-blue-600 transition-colors duration-200 ease-in-out" 
      to="/usermenu"
    >
      <!-- User Avatar -->
      <UAvatar 
        size="xs" 
        class="ml-[0.2rem]" 
        :src="userInfo.photoUrl || defaultAvatar"
        alt="User avatar"
      />
      
      <!-- Username -->
      <p class="text-sm font-semibold flex text-center px-2 mr-1">
        {{ userInfo.firstName || userInfo.username || 'User' }}
      </p>
    </UButton>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const userInfo = ref({
  username: '',
  firstName: '',
  lastName: '',
  photoUrl: '',
  id: null
})

export const useTelegramApi = () => {
  const getUserInfo = () => {
    const tg = window.Telegram?.WebApp
    return {
      username: tg?.initDataUnsafe?.user?.username || 'User',
      firstName: tg?.initDataUnsafe?.user?.first_name,
      lastName: tg?.initDataUnsafe?.user?.last_name,
      photoUrl: tg?.initDataUnsafe?.user?.photo_url,
      id: tg?.initDataUnsafe?.user?.id
    }
  }

  return {
    getUserInfo
  }
}
// Default avatar if user has no photo
const defaultAvatar = 'https://www.gravatar.com/avatar/?d=mp&s=64';
</script>