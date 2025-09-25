<template>
  <div
    class="flex flex-col w-full mt-4 space-y-6 justify-center overflow-hidden"
  >
    <div class="flex flex-col justify-between items-center">
      <CustomButton
        text="Settings"
        icon="carbon:settings"
        link="/menu/settings"
      />
      <!-- <span class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"></span>
    <CustomButton text="Address Book" icon="stash:save-ribbon-duotone" /> -->
      <!-- <CustomButton text="Security" icon="prime:lock" link="/menu/security" /> -->
      <span
        class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <CustomButton
        text="Privacy Policy"
        icon="f7:doc"
        link="/menu/privacy_policy"
      />
      <span
        class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <CustomButton
        text="Compliance Policy"
        icon="ic:outline-policy"
        link="/menu/compliance_policy"
      />
      <span
        class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <CustomButton
        text="cPay FAQ"
        icon="mingcute:question-line"
        link="/menu/faq"
      />
      <span
        class="border-[0.1rem] ml-[7.2rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <CustomButton
        text="Contact Us"
        icon="mingcute:chat-1-line"
        link="/menu/contact"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
</script>
