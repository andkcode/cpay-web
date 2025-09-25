<template>
  <div class="flex flex-col w-full mt-4 space-y-6 justify-center overflow-hidden">
    <div class="flex flex-col justify-between items-center">
    <CustomButton text="Settings" icon="carbon:settings" link="/menu/settings" />
    <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Address Book" icon="stash:save-ribbon-duotone" />
    </div>
    <CustomButton text="Security" icon="prime:lock" />
    <div class="flex flex-col justify-between items-center">
    <CustomButton text="Privacy Policy" icon="f7:doc" />
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Compliance Policy" icon="ic:outline-policy" />
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Crypto Bot FAQ" icon="mingcute:question-line" />
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Crypto Bot Features" icon="lets-icons:lamp" />
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Contact Us" icon="mingcute:chat-1-line" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

</script>