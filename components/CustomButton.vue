<template>
  <div class="w-full">
    <UButton class="bg-transparent hover:bg-transparent flex justify-between active:bg-transparent" :to="link">

        <div class="flex flex-row items-center justify-center gap-4">
        <div class="flex justify-center items-center rounded-sm bg-[#ced6d601] px-1 py-1 hover:bg-blue-800 transition-colors">
          <UIcon :name="icon" class="cursor-pointer flex items-center flex-row justify-between text-[1.5rem] text-white" />
          </div>
        <h1 class="text-[1.1rem] font-semibold text-white">{{ text }}</h1>
        </div>
 
        <UIcon name="iconamoon:arrow-right-2-light" class="text-[1.5rem] flex self-center justify-self-center text-white" />
    </UButton>
  </div>
</template>

<script lang="ts" setup>
defineProps({
  text: String,
  icon: String,
  link: String
})
</script>

<style>

</style>