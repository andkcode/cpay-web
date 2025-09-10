<template>
  <div class="flex flex-col w-full mt-4 space-y-4 justify-center overflow-hidden">
    <div class="flex flex-col justify-between items-center">
    <CustomButton text="Settings" icon="carbon:settings" link="/settings"/>
    <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Adress Book" icon="stash:save-ribbon-duotone" link="/adress-book"/>
    </div>
    <CustomButton text="Security" icon="prime:lock" link="/security"/>
    <div class="flex flex-col justify-between items-center">
    <CustomButton text="Privacy Policy" icon="f7:doc" link="/privacy-policy"/>
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Compliance Policy" icon="ic:outline-policy" link="/compliance-policy"/>
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Crypto Bot FAQ" icon="mingcute:question-line" link="/crypto-bot-faq"/>
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Crypto Bot Features" icon="lets-icons:lamp" link="/crypto-bot-features"/>
        <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Contact Us" icon="mingcute:chat-1-line" link="/contact"/>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

</script>