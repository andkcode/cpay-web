<template>
    <div class="app">
    <ClientOnly>
        <UApp>  
            <Header v-if="$route.path === '/'" class="h-[4vh] flex-shrink-0"/>
            <main class="flex-1 overflow-auto">
                <slot/>
            </main>
        </UApp>
    </ClientOnly>
    </div>
</template>

<script setup lang="ts">
useHead({
    script: [
        { 
            src: 'https://telegram.org/js/telegram-web-app.js',
            defer: true,
            crossorigin: 'anonymous',
            nonce: 'telegram-web-app'
        }
    ]
})
</script>