<template>
    <div class="flex flex-col mx-auto items-center">

        <section class="flex flex-col items-center justify-center w-full my-6">
            <div class="balance flex items-center justify-center">
                <UIcon name="pepicons-pop:dollar" class="text-gray-300" />
                <h1 class="">{{ showBalance ? balance : hidedBalance }} </h1>
                <UButton :icon="showBalance ? 'mdi:eye' : 'mdi:eye-off'" @click="toggleShowBalance" class="text-gray-300 cursor-pointer text-[1.5rem] bg-transparent hover:bg-transparent active:bg-transparent " />
            </div>
            <span class="text-gray-300 text-[1rem] flex flex-row">Total Balance in <CurrencyLink text="USD"/></span>   
        </section>

        <section class="flex flex-col items-center justify-center w-full ">
        <div class="flex flex-row items-center justify-center gap-6">
            <!-- Deposit Button -->
            <button class="cursor-pointer flex flex-col items-center justify-center">
            <UButton to="/deposit"
                icon="ic:round-call-received"
                class="bg-blue-600 active:bg-blue-800 hover:bg-blue-800 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-blue-600 font-semibold">Deposit</p>
            </button>

            <!-- Withdraw Button -->
            <button class="cursor-pointer flex flex-col items-center justify-center">
            <UButton
                icon="ic:round-call-made" to="/withdraw"
                class="bg-blue-600 active:bg-blue-800 hover:bg-blue-800 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-blue-600 font-semibold">Withdraw</p>
            </button>
        </div>
        </section>

        <CryptoAssets :balance = "balance" :showBalance="showBalance" :hidedBalance="hidedBalance" />
    </div>
</template>
<script setup lang="ts">
import { defineProps } from 'vue';

const showBalance = ref(true);

const hidedBalance = "•••";

const props = defineProps<{
  balance?: bigint
}>()

function toggleShowBalance() {
  showBalance.value = !showBalance.value
}

const balance = props.balance ?? 0.911
</script>