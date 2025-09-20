<template>
    <span
      class="text-blue-600 font-semibold mx-1" 
    > 
      {{ text }}
    </span>
</template>

<script lang="ts" setup>
defineProps({
  text: String,
})
</script>

<style>

</style>