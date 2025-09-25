<template>
  <div class="w-full cursor-pointer group">
    <UButton
      class="bg-transparent py-3 hover:bg-transparent cursor-pointer flex justify-between active:bg-transparent"
      :to="link"
    >
      <div
        class="flex flex-row items-center justify-center gap-4 cursor-pointer"
      >
        <div
          class="flex justify-center items-center rounded-sm bg-[#ced6d601] px-1 py-1 group group-hover:bg-blue-600 active:bg-blue-800 transition-colors cursor-pointer duration-200"
        >
          <UIcon
            :name="icon"
            class="cursor-pointer flex items-center flex-row justify-between text-[1.5rem] text-white"
          />
        </div>
        <h1 class="text-[1.1rem] font-semibold text-white">{{ text }}</h1>
      </div>

      <UIcon
        name="iconamoon:arrow-right-2-light"
        class="text-[1.5rem] flex self-center justify-self-center transition-colors duration-200 group-hover:text-blue-600 active:text-blue-800 text-white"
      />
    </UButton>
  </div>
</template>

<script lang="ts" setup>
defineProps({
  text: String,
  icon: String,
  link: String,
})
</script>

<style></style>
