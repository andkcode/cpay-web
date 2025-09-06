<template>
    <div class="app">
    <UApp>  
        <Header v-if="$route.path === '/'" class="h-[4vh] flex-shrink-0"/>
        <main class="flex-1 overflow-auto">
            <slot/>
        </main>
    </UApp>
    </div>
</template>

<script setup lang="ts">
</script>