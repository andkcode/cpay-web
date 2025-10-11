<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthApi } from '~/composables/useAuthApi'

const { detectTelegramUser, issueSecureJwt } = useAuthApi()

onMounted(async () => {
  await detectTelegramUser()
  await issueSecureJwt().catch(() => {})
})
</script>
