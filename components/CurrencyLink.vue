<template>
    <span
      class="text-blue-600 font-bold mx-1" 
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