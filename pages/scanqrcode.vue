<template>
  <div class="fixed inset-0 flex items-center justify-center">
    <div class="rounded-2xl p-8 w-[90%] max-w-md flex flex-col items-center">
      <h1 class="text-2xl font-bold text-white mb-2">Scan QR Code</h1>
      <p class="text-gray-400 text-center mb-6">Scan QR code to pay</p>

      <!-- QR Code Scanner -->
      <div
        class="w-full aspect-square rounded-xl overflow-hidden border-4 border-blue-500 shadow-lg"
      >
        <qrcode-stream @decode="onDecode" @init="onInit" />
      </div>

      <!-- Flashlight button -->
      <div
        class="flex items-center justify-center bg-gray-700 rounded-full mt-6 px-3 py-3"
      >
        <UIcon name="solar:flashlight-on-bold" class="text-[2rem]" />
      </div>

      <!-- Result -->
      <div
        v-if="result"
        class="mt-6 w-full bg-blue-100 text-blue-800 p-3 rounded-lg text-center font-medium"
      >
        ✅ Scanned: {{ result }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { QrcodeStream } from 'vue-qrcode-reader'

const result = ref<string | null>(null)

function onDecode(decodedString: string) {
  result.value = decodedString
}

function onInit(promise: Promise<void>) {
  promise.catch((error) => {
    console.error(error)
    alert('Camera access denied or unavailable.')
  })
}
</script>

<style></style>
