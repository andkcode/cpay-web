<template>
  <div class="flex flex-col w-full mt-4">
    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center">
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>
    <!-- Error -->
    <div v-else-if="error" class="text-center text-red-500">
      {{ $t(error) }}
    </div>

    <!-- Transaction Details -->
    <div v-else-if="transaction" class="flex flex-1 flex-col w-full pb-20">
      <!-- Icon / Type / Summary -->
      <section
        class="flex flex-col space-y-4 items-center justify-center w-full"
      >
        <!-- Icon -->
        <div
          v-if="tokenIcon"
          class="w-20 h-20 flex items-center justify-center rounded-full overflow-hidden shadow-lg"
        >
          <img
            :src="tokenIcon"
            :alt="transaction?.token"
            class="w-20 object-cover rounded-full"
          />
        </div>
        <span
          v-else
          class="text-xl font-bold w-20 h-20 flex items-center justify-center text-white rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg"
        >
          {{ transaction?.token || '?' }}
        </span>

        <!-- Transaction Info -->
        <div class="flex flex-col items-center space-y-1">
          <!-- Type -->
          <h1 class="text-base font-normal text-white">
            {{ getTransactionTypeText }}
          </h1>

          <!-- Amount -->
          <div
            class="flex flex-col items-center space-y-1"
          >
            <h2 class="text-2xl font-semibold tracking-wide">
              <span :class="getTransactionColor(transaction, resolvedUserId)" class="font-medium">
                {{ getTransactionSign(transaction, resolvedUserId) }}{{ formatAmount(transaction.amount, 6) }} {{ transaction.token }}
              </span>
            </h2>
            <h3 class="text-sm text-[#9b9b9b]">
              ${{ formatAmount(transaction.amount * tokenPrice, 2) }}
            </h3>
          </div>
        </div>

        <section
          class="flex flex-col items-center justify-center w-full space-y-4 relative"
        >
          <!-- Transaction ID Row -->
          <div
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200"
            @click="copyToClipboard"
          >
            <div class="flex flex-row space-x-3  items-center">
              <UButton
                class="flex items-center cursor-pointer justify-center rounded-full w-10 h-10 bg-blue-800 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-300 group-hover:bg-blue-700 group-active:bg-blue-600"
              >
                <UIcon name="heroicons:hashtag-16-solid" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start justify-center">
                <span class="text-xs text-[#9b9b9b]">{{
                  $t('statusAndId')
                }}</span>
                <h3 class="text-sm text-white font-bold space-y-0.5 uppercase">
                  {{ historyApi.getStatusLabel(transaction.status, '') }}
                  󠁯·
                  <span class="text-blue-600 font-bold normal-case"
                    >#{{ transaction.type === 'deposit' || transaction.type === 'withdrawal' ? transaction.id : transaction.publicId }}</span>
                </h3>
              </div>
            </div>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copyId"
                :name="copyId ? 'fluent-mdl2:accept-medium' : 'ci:copy'"
                class="w-5 h-5 cursor-pointer rounded-sm group text-[#9b9b9b] p-1 duration-300"
                :class="copyId ? 'bg-blue-600 text-white' : 'group-hover:bg-blue-600'"
              />
            </Transition>
          </div>

          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
            v-if="transaction.type === 'invoice' || transaction.type === 'check'"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="material-symbols:person-outline-rounded" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('createdBy') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  @{{ transaction.creatorTelegramUsername }}
                </h3>
              </div>
            </div>
          </div>

          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
            v-if="transaction.activatedByUsername && (transaction.type === 'invoice' || transaction.type === 'check')"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="material-symbols:check-rounded" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('activatedBy') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  @{{ transaction.activatedByUsername }}
                </h3>
              </div>
            </div>
          </div>

          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
            v-if="transaction.type === 'invoice' && transaction.description"
          >
            <div class="flex flex-row space-x-3 items-start">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="streamline-plump:description-remix" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('description') }}</span>
                <h3 class="flex flex-col items-start max-w-[62rem] break-all whitespace-pre-wrap">
                  {{ transaction.description }}
                </h3>
              </div>
            </div>
          </div>

          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
            v-if="transaction.type === 'check' && transaction.note"
          >
            <div class="flex flex-row space-x-3 items-start">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="streamline-plump:description-remix" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('note') }}</span>
                <h3 class="text-sm text-white font-semibold flex flex-col items-start max-w-[62rem] break-all whitespace-pre-wrap">
                  {{ transaction.note }}
                </h3>
              </div>
            </div>
          </div>

          <!-- Date Row -->
          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="lets-icons:date-today" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ transaction.type === 'deposit' || transaction.type === 'withdrawal' ? $t('date') : $t('createdAt') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  {{ formatTransactionDate(transaction.date) }}
                </h3>
              </div>
            </div>
          </div>

          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
          v-if="transaction.statusCheck === 'pending' && (transaction.type === 'check')"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-yellow-600 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="pajamas:expire" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('expiresAt') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  {{ formatTransactionDate(transaction.expiresAt) }}ㆍ{{ timeRemaining }}
                </h3>
              </div>
            </div>
          </div>

          <!-- Address Row -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200"
            @click="copyToClipboardAddress"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-200 group-hover:bg-blue-700 group-active:bg-blue-600"
              >
                <UIcon name="ic:round-call-made" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start justify-center space-y-0.5">
                <span class="text-xs text-[#9b9b9b]">{{ $t('to') }}</span>
                <h3 class="text-sm text-white">
                  <span class="text-blue-600 font-semibold">{{
                    formatTxHash(transaction.address)
                  }}</span>
                </h3>
              </div>
            </div>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copyAddress"
                :name="copyAddress ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 duration-200 text-blue-600 transition-text group-hover:text-white group-active:text-white"
              />
            </Transition>
          </div>

          <!-- Chain Row -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <img
                :src="chainIcon"
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              />
              <div class="flex flex-col space-y-1 items-start justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('chain') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  {{ chainData.fullName }}
                </h3>
              </div>
            </div>
          </div>

          <!-- Amount Breakdown -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-col items-start w-full justify-between overflow-hidden cursor-default transition-colors duration-200"
          >
            <div
              class="flex items-center flex-row space-y-4 space-x-3 relative"
            >
              <img
                :src="tokenIcon"
                alt="token"
                class="w-10 h-10 rounded-full"
              />
              <div class="flex flex-col space-y-0.5">
                <p class="text-xs text-[#9b9b9b]">{{ $t('amount') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatAmount(transaction.amount, 8) }}
                  {{ transaction.token }} (${{
                    formatAmount(transaction.amount * tokenPrice, 2)
                  }})
                </p>
              </div>
              <!-- connecting lines -->
              <div
                class="absolute left-[1.2rem] top-[3rem] bg-[#363636] w-[2px] h-8 rounded-full"
              ></div>
              <div
                class="absolute left-[1.8rem] top-[4.3rem] rotate-90 bg-[#363636] w-[2px] h-5 rounded-full"
              ></div>
            </div>

            <!-- Fee -->
            <div class="flex items-center px-13 space-y-4 relative">
              <div class="flex flex-col">
                <p class="text-xs text-[#9b9b9b]">{{ $t('fee') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatAmount(withdrawalFee, 8) }} {{ transaction.token }} (${{
                    formatAmount(withdrawalFee * tokenPrice, 2)
                  }})
                </p>
              </div>
              <div
                class="absolute left-[1.2rem] top-[3rem] bg-[#363636] w-[2px] h-8 rounded-full"
              ></div>
              <div
                class="absolute left-[1.8rem] top-[4.3rem] rotate-90 bg-[#363636] w-[2px] h-5 rounded-full"
              ></div>
            </div>

            <!-- Sending Amount -->
            <div class="flex items-center px-13">
              <div class="flex flex-col">
                <p class="text-xs text-[#9b9b9b]">{{ $t('youSend') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatAmount(transaction.amount - withdrawalFee, 8) }}
                  {{ transaction.token }} (${{
                    formatAmount((transaction.amount - withdrawalFee) * tokenPrice, 2)
                  }})
                </p>
              </div>
            </div>
          </div>

          <!-- Explorer Link -->
          <a
            v-if="
              (transaction.type === 'deposit' ||
              transaction.type === 'withdrawal') && transaction.txHash
            "
            target="_blank"
            :href="explorerUrl"
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-200 group-hover:bg-blue-700 group-active:bg-blue-600"
              >
                <UIcon name="mynaui:bitcoin" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start justify-center space-y-0.5">
                <span class="text-xs text-[#9b9b9b]">{{
                  $t('transaction')
                }}</span>
                <h3 class="text-sm text-white">
                  <span class="text-blue-600 font-semibold flex flex-row"
                    >{{ formatTxHash(transaction.txHash) }}
                    <UIcon
                      name="mi:arrow-right-up"
                      class="w-4 h-4 flex self-center justify-self-center"
                  /></span>
                </h3>
              </div>
            </div>
          </a>
        </section>
      </section>

      <div class="w-full justify-center flex-row flex space-x-6 fixed bottom-4 right-0 left-0" v-if="transaction.type === 'check' && transaction.statusCheck === 'pending' || transaction.type === 'invoice' && transaction.statusInvoice === 'pending'">
      <!-- Cancel Button (Fixed Position) -->
       <UModal v-model:open="modalRef"
       title="Are you sure you want to cancel this transaction?" 
       description="This action cannot be undone."
      :close="{
        color: 'neutral',
        variant: 'outline',
        class: 'rounded-full cursor-pointer'
      }"
      scrollable
       >
      <div 
        v-if="showCancelButton" 
        class=""
      >
        <UButton 
          class="px-6 py-3 rounded-full flex flex-row text-sm items-center justify-center cursor-pointer text-center duration-300 hover:bg-red-700 active:bg-red-800 bg-red-600 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="cancelling"
        >
          <span v-if="cancelling">{{ $t('cancelling') }}...</span>
          <span v-else>
            {{ transaction.type === 'check' ? $t('CANCEL CHECK') : $t('CANCEL INVOICE') }}
          </span>
        </UButton>
      </div>

      <!-- Cancel Error Message -->
      <div 
        v-if="cancelError" 
        class=""
      >
        <div class="bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg">
          {{ cancelError }}
        </div>
      </div>
        <template #body>
          <Placeholder class="flex items-center justify-between space-x-6 flex-row">
          <UButton label="Close" @click="closeModal" class="cursor-pointer px-2 py-2 text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-700"/>
          <UButton label="Cancel" class="cursor-pointer px-2 py-2 bg-red-600 hover:bg-red-700 active:bg-red-700 text-white" @click="cancelTransaction"/>
          </Placeholder>
        </template>
      </UModal>

        <UButton v-if="transaction.type === 'check' && transaction.statusCheck === 'pending' || transaction.type === 'invoice' && transaction.statusInvoice === 'pending'"
        @click="transaction.type === 'check' ? shareCheck() : shareInvoice()"
          class="px-6 py-3 rounded-full flex flex-row text-sm items-center justify-center cursor-pointer text-center duration-300 hover:bg-blue-700 active:bg-blue-700 bg-blue-600 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="cancelling"
        >
          <span v-if="cancelling">{{ $t('cancelling') }}...</span>
          <span v-else>
            {{ transaction.type === 'check' ? $t('SHARE CHECK') : $t('SHARE INVOICE') }}
          </span>
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useCheckStore } from '@/stores/useCheckStore'
import { useInvoiceStore } from '@/stores/useInvoiceStore'
import { useHistoryApi, type TransactionUI } from '@/composables/useHistoryApi'
import { formatAmount } from '~/utils/formatFunctions'
import { useAuthStore } from '@/stores/useAuthStore'
import { useAuthApi } from '@/composables/useAuthApi'
import { useI18n } from 'vue-i18n'

const now = ref(Date.now())

const route = useRoute()
const modalRef = ref(false)
const closeModal = () => {
  modalRef.value = false
}

const props = defineProps<{
  userId?: number | string
}>()

const langCookie = useCookie('i18n_redirected')
const currentLang = langCookie.value || 'en'

const router = useRouter()
const checkStore = useCheckStore()
const invoiceStore = useInvoiceStore()
const historyStore = useHistoryStore()
const tokenStore = useTokenStore()
const historyApi = useHistoryApi()
const authStore = useAuthStore()
const authApi = useAuthApi()
const { t: $t, locale } = useI18n()

const transaction = ref<TransactionUI | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const copyId = ref(false)
const copyAddress = ref(false)
const cancelling = ref(false)
const cancelError = ref<string | null>(null)

const resolvedUserId = computed(() => props.userId ?? authApi.devTelegramId)

const telegramUsername = computed(() => {
  return user.value?.username || 'Unknown User'
})


const telegramUser = ref<any>(
  JSON.parse(localStorage.getItem('telegramUser') || 'null')
)

const {
  getTransactionLabel,
  getTransactionSign,
  getTransactionColor,
  getTransactionIcon,
  getStatusBadgeClass,
  getStatusBgClass,
  getStatusLabel
} = historyApi

const { user } = storeToRefs(authStore)

// Chain explorers mapping
const chainExplorers: Record<string, string> = {
  ETH: 'https://etherscan.io/tx/',
  ETHEREUM: 'https://etherscan.io/tx/',
  BEP20: 'https://bscscan.com/tx/',
  BNB_SMART_CHAIN: 'https://bscscan.com/tx/',
  BINANCE_SMART_CHAIN: 'https://bscscan.com/tx/',
  TRON: 'https://tronscan.io/#/tx/',
  TRX: 'https://tronscan.io/#/tx/',
  TON: 'https://tonviewer.com/',
  MATIC: 'https://polygonscan.com/tx/',
  POLYGON: 'https://polygonscan.com/tx/',
  ARB: 'https://arbiscan.io/tx/',
  ARBITRUM: 'https://arbiscan.io/tx/',
  OP: 'https://optimistic.etherscan.io/tx/',
  OPTIMISM: 'https://optimistic.etherscan.io/tx/',
  AVAX: 'https://snowtrace.io/tx/',
  AVALANCHE: 'https://snowtrace.io/tx/',
  BASE: 'https://basescan.org/tx/',
  FTM: 'https://ftmscan.com/tx/',
  FANTOM: 'https://ftmscan.com/tx/',
  CELO: 'https://celoscan.io/tx/',
  GNOSIS: 'https://gnosisscan.io/tx/',
  NEAR: 'https://nearblocks.io/tx/',
  SOL: 'https://solscan.io/account/',
  SOLANA: 'https://solscan.io/account/',
  ZKSYNC: 'https://explorer.zksync.io/tx/',
  SCROLL: 'https://scrollscan.com/tx/',
  LINEA: 'https://lineascan.build/tx/',
  MANTLE: 'https://mantlescan.xyz/tx/',
  BLAST: 'https://blastscan.io/tx/',
  METIS: 'https://andromeda-explorer.metis.io/tx/',
  AURORA: 'https://explorer.aurora.dev/tx/',
  GOERLI: 'https://goerli.etherscan.io/tx/',
  SEPOLIA: 'https://sepolia.etherscan.io/tx/',
  MUMBAI: 'https://mumbai.polygonscan.com/tx/',
  BSCTEST: 'https://testnet.bscscan.com/tx/',
  ARBSEPOLIA: 'https://sepolia.arbiscan.io/tx/',
  OPSEPOLIA: 'https://sepolia-optimism.etherscan.io/tx/',
}

// Multilingual messages for sharing
const shareMessages: Record<string, (amount: string, token: string, checkId: string, username: string, description: string, paymentLink: string) => string> = {
  en: (amount, token, invoiceId, username, description, paymentLink) =>
    `\n💰 Amount: **${amount} ${token}**\n🔖 Invoice ID: \`${invoiceId}\`\n👤 Issued by: @${username}${description ? `\n📝 Description: ${description}` : ''}\n\n💳 Click to pay: ${paymentLink}`,

  es: (amount, token, invoiceId, username, description, paymentLink) =>
    `\n💰 Monto: **${amount} ${token}**\n🔖 ID de Factura: \`${invoiceId}\`\n👤 Emitido por: @${username}${description ? `\n📝 Descripción: ${description}` : ''}\n\n💳 Clic para pagar: ${paymentLink}`,

  pr: (amount, token, invoiceId, username, description, paymentLink) =>
    `\n💰 Valor: **${amount} ${token}**\n🔖 ID da Fatura: \`${invoiceId}\`\n👤 Emitido por: @${username}${description ? `\n📝 Descrição: ${description}` : ''}\n\n💳 Clique para pagar: ${paymentLink}`,

  ru: (amount, token, invoiceId, username, description, paymentLink) =>
    `\n💰 Сумма: **${amount} ${token}**\n🔖 ID Счета: \`${invoiceId}\`\n👤 Выдан: @${username}${description ? `\n📝 Описание: ${description}` : ''}\n\n💳 Нажмите для оплаты: ${paymentLink}`,

  ar: (amount, token, invoiceId, username, description, paymentLink) =>
    `\n💰 المبلغ: **${amount} ${token}**\n🔖 معرف الفاتورة: \`${invoiceId}\`\n👤 صادرة من: @${username}${description ? `\n📝 الوصف: ${description}` : ''}\n\n💳 انقر للدفع: ${paymentLink}`,

  zh: (amount, token, invoiceId, username, description, paymentLink) =>
    `\n💰 金额: **${amount} ${token}**\n🔖 发票ID: \`${invoiceId}\`\n👤 发行人: @${username}${description ? `\n📝 描述: ${description}` : ''}\n\n💳 点击支付: ${paymentLink}`,
}

/**
 * Share check via Telegram - matches deposit page implementation
 */
const shareInvoice = () => {
  if (!transaction.value) return

  const botUsername = 'wal_loc_bot'

  const paymentLink = `https://t.me/${botUsername}?start=invoice_${transaction.value.publicId}`

  const makeMessage = shareMessages[currentLang] || shareMessages.en
  const message = makeMessage(
    transaction.value.amount,
    transaction.value.token,
    transaction.value.publicId,
    telegramUsername.value,
    transaction.value.description,
    paymentLink
  )
  
  if (window.Telegram?.WebApp) {
    const platform = window.Telegram.WebApp.platform
    if (['android', 'ios', 'mobile'].includes(platform)) {
      shareInvoiceMobile(message)
    } else {
      shareInvoiceDesktop(message)
    }
  } else {
    // Fallback to native share or Telegram web
    if (window.innerWidth <= 768) {
      shareInvoiceMobile(message)
    } else {
      shareInvoiceDesktop(message)
    }
  }
}

async function shareInvoiceMobile(message: string) {
  const translatedText = {
    en: '💳 Cpay Wallet Invoice 💳',
    es: '💳 Factura de Cpay Wallet 💳',
    pr: '💳 Fatura da Cpay Wallet 💳',
    ru: '💳 Счет Cpay Wallet 💳',
    ar: '💳 فاتورة محفظة Cpay 💳',
    zh: '💳 Cpay 钱包发票 💳',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLinkMobile = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`

  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openTelegramLink(telegramLinkMobile)
    return
  }

  // Try native Web Share API
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Check Created',
        text: message,
      })
      return
    } catch (err) {
      console.error('Share failed:', err)
    }
  }

  // Fallback to opening Telegram
  window.open(telegramLinkMobile, '_blank')
}

function shareInvoiceDesktop(message: string) {
  const translatedText = {
    en: '💳 Cpay Wallet Invoice 💳',
    es: '💳 Factura de Cpay Wallet 💳',
    pr: '💳 Fatura da Cpay Wallet 💳',
    ru: '💳 Счет Cpay Wallet 💳',
    ar: '💳 فاتورة محفظة Cpay 💳',
    zh: '💳 Cpay 钱包发票 💳',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLink = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openLink(telegramLink)
  } else {
    window.open(telegramLink, '_blank')
  }
}

// Multilingual messages for sharing
const shareMessagesCheck: Record<string, (amount: string, token: string, checkId: string, username: string, note: string, activationLink: string) => string> = {
  en: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Amount: **${amount} ${token}**\n💎 Check ID: \`${checkId}\`\n👤 From: @${username}${note ? `\n📝 Note: ${note}` : ''}\n\n⏰ Claim it before it expires!\n\n🔗 ${activationLink}`,

  es: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Cantidad: **${amount} ${token}**\n💎 ID del cheque: \`${checkId}\`\n👤 De: @${username}${note ? `\n📝 Nota: ${note}` : ''}\n\n⏰ ¡Reclámalo antes de que caduque!\n\n🔗 ${activationLink}`,

  pr: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Quantia: **${amount} ${token}**\n💎 ID do cheque: \`${checkId}\`\n👤 De: @${username}${note ? `\n📝 Nota: ${note}` : ''}\n\n⏰ Reivindique antes que expire!\n\n🔗 ${activationLink}`,

  ru: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Сумма: **${amount} ${token}**\n💎 ID чека: \`${checkId}\`\n👤 От: @${username}${note ? `\n📝 Примечание: ${note}` : ''}\n\n⏰ Получите его до истечения срока!\n\n🔗 ${activationLink}`,

  ar: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 المبلغ: **${amount} ${token}**\n💎 معرف الشيك: \`${checkId}\`\n👤 من: @${username}${note ? `\n📝 ملاحظة: ${note}` : ''}\n\n⏰ اطلبه قبل انتهاء صلاحيته!\n\n🔗 ${activationLink}`,

  zh: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 金额: **${amount} ${token}**\n💎 支票ID: \`${checkId}\`\n👤 来自: @${username}${note ? `\n📝 备注: ${note}` : ''}\n\n⏰在过期前领取!\n\n🔗 ${activationLink}`,
}

/**
 * Share check via Telegram - matches deposit page implementation
 */
const shareCheck = () => {
  if (!transaction.value) return

  const botUsername = 'wal_loc_bot'

  const activationLink = `https://t.me/${botUsername}?start=check_${transaction.value.publicId}`

  const makeMessage = shareMessagesCheck[currentLang] || shareMessagesCheck.en
  const message = makeMessage(
    transaction.value.amount,
    transaction.value.token,
    transaction.value.publicId,
    telegramUsername.value,
    transaction.value.note,
    activationLink
  )
  
  if (window.Telegram?.WebApp) {
    const platform = window.Telegram.WebApp.platform
    if (['android', 'ios', 'mobile'].includes(platform)) {
      shareCheckMobile(message)
    } else {
      shareCheckDesktop(message)
    }
  } else {
    // Fallback to native share or Telegram web
    if (window.innerWidth <= 768) {
      shareCheckMobile(message)
    } else {
      shareCheckDesktop(message)
    }
  }
}

async function shareCheckMobile(message: string) {
  const translatedText = {
    en: '🎁 Cpay Wallet Check 🎁',
    es: '🎁 Cheque de Cpay Wallet 🎁',
    pr: '🎁 Cheque da Cpay Wallet 🎁',
    ru: '🎁 Чек Cpay Wallet 🎁',
    ar: '🎁 شيك محفظة Cpay 🎁',
    zh: '🎁 Cpay 钱包支票 🎁',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLinkMobile = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`

  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openTelegramLink(telegramLinkMobile)
    return
  }

  // Try native Web Share API
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Check Created',
        text: message,
      })
      return
    } catch (err) {
      console.error('Share failed:', err)
    }
  }

  // Fallback to opening Telegram
  window.open(telegramLinkMobile, '_blank')
}

function shareCheckDesktop(message: string) {
  const translatedText = {
    en: '🎁 Cpay Wallet Check 🎁',
    es: '🎁 Cheque de Cpay Wallet 🎁',
    pr: '🎁 Cheque da Cpay Wallet 🎁',
    ru: '🎁 Чек Cpay Wallet 🎁',
    ar: '🎁 شيك محفظة Cpay 🎁',
    zh: '🎁 Cpay 钱包支票 🎁',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLink = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openLink(telegramLink)
  } else {
    window.open(telegramLink, '_blank')
  }
}

const timeRemaining = computed(() => {
  if (!transaction.value?.expiresAt) return ''
  
  const expiryTime = new Date(transaction.value.expiresAt).getTime()
  const currentTime = now.value
  const diff = expiryTime - currentTime
  
  if (diff <= 0) return 'Expired'
  
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  } else if (minutes > 0) {
    return `${minutes}m`
  } else {
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)
    return `${seconds}s`
  }
})

const telegramUserId = computed(() => authApi.devTelegramId || null)

const showCancelButton = computed(() => {
  if (!transaction.value || !telegramUserId.value) {
    console.log('showCancelButton: Missing transaction or telegramUserId', {
      hasTransaction: !!transaction.value,
      telegramUserId: telegramUserId.value
    })
    return false
  }
  
  const isInvoiceOrCheck = transaction.value.type === 'invoice' || transaction.value.type === 'check'
  const isCreator = transaction.value.creatorTelegramId === telegramUserId.value
  const isPending = transaction.value.statusCheck === 'pending' || !transaction.value.statusCheck
  
  console.log('showCancelButton debug:', {
    type: transaction.value.type,
    isInvoiceOrCheck,
    creatorTelegramId: transaction.value.creatorTelegramId,
    telegramUserId: telegramUserId.value,
    isCreator,
    statusCheck: transaction.value.statusCheck,
    isPending,
    result: isInvoiceOrCheck && isCreator && isPending
  })
  
  // Show cancel button only if user is creator and transaction is cancellable
  return isInvoiceOrCheck && isCreator && isPending
})

const cancelTransaction = async () => {
  if (!transaction.value?.publicId || cancelling.value) {
    return
  }

  // Clear any previous errors
  cancelError.value = null
  cancelling.value = true

  try {
    if (transaction.value.type === 'check') {
      const cancelledCheck = await checkStore.cancelCheck(transaction.value.publicId)

      if (cancelledCheck && cancelledCheck.publicId) {
        router.push({
          path: '/check/cancel',
          query: {
            checkData: JSON.stringify({
              publicId: cancelledCheck.publicId,
              token: cancelledCheck.token,
              amount: cancelledCheck.amount,
            }),
          },
        })
      } else {
        throw new Error('Invalid check response')
      }
    } else if (transaction.value.type === 'invoice') {
      const cancelledInvoice = await invoiceStore.cancelInvoice(transaction.value.publicId)

      if (cancelledInvoice && cancelledInvoice.publicId) {
        router.push({
          path: '/invoice/cancel',
          query: {
            invoiceData: JSON.stringify({
              publicId: cancelledInvoice.publicId,
              token: cancelledInvoice.token,
              amount: cancelledInvoice.amount,
            }),
          },
        })
      } else {
        throw new Error('Invalid invoice response')
      }
    }
  } catch (err: any) {
    console.error('[CancelTransaction] Cancellation failed:', err)
    cancelError.value = err.message || $t('cancellationFailed')
    
    // Auto-hide error after 3 seconds
    setTimeout(() => {
      cancelError.value = null
    }, 3000)
  } finally {
    cancelling.value = false
  }
}

// Computed properties from stores
const tokenData = computed(() => {
  if (!transaction.value?.token) return null
  return tokenStore.getToken(transaction.value.token)
})

const tokenPrice = computed(() => tokenData.value?.price || 0)
const withdrawalFee = computed(() => tokenData.value?.withdrawalFee || 0)

const chainData = computed(() => {
  if (!transaction.value?.chain) return null
  return tokenStore.getChainByName(transaction.value.chain, transaction.value.token)
})

const tokenIcon = computed(() => {
  if (!transaction.value?.token) return null
  return tokenStore.getTokenIcon(transaction.value.token)
})

const chainIcon = computed(() => {
  if (!transaction.value?.chain) return '/chain/default-chain.png'
  return tokenStore.getChainIcon(transaction.value.chain)
})

const explorerUrl = computed(() => {
  if (!transaction.value?.chain || !transaction.value?.txHash) return '#'
  const key = transaction.value.chain.toUpperCase().trim().replace(/\s+/g, '')
  const base = chainExplorers[key]

  if (base) {
    return `${base}${transaction.value.txHash}`
  }

  return `https://www.google.com/search?q=${encodeURIComponent(
    `${transaction.value.chain} explorer ${transaction.value.txHash}`
  )}`
})

const isCreator = computed(() => {
  if (!transaction.value || !telegramUser.value) return false
  return (
    ['invoice', 'check'].includes(transaction.value.type) &&
    transaction.value.creatorTelegramId === telegramUser.value.id
  )
})

const checkStatusText = computed(() => {
  switch (transaction.value?.statusCheck) {
    case 'pending':
      return $t('checkIsNotActivated')
    case 'activated':
      return $t('checkIsActivated')
    case 'expired':
      return $t('checkHasExpired')
    case 'cancelled':
      return $t('checkIsCancelled')
    default:
      return ''
  }
})

const invoiceStatusText = computed(() => {
  switch (transaction.value?.statusInvoice) {
    case 'pending':
      return $t('invoiceIsNotPaid')
    case 'paid':
      return $t('invoiceIsPaid')
    case 'cancelled':
      return $t('invoiceIsCancelled')
    default:
      return ''
  }
})

const getTransactionTypeText = computed(() => {
  if (!transaction.value) return ''

  const typeMap: Record<string, string> = {
    deposit: $t('depositedFunds'),
    withdrawal: $t('madeAWithdrawal'),
    invoice: invoiceStatusText.value || $t('invoiceTransaction'),
    check: checkStatusText.value || $t('checkTransaction'),
  }

  return typeMap[transaction.value.type] || 'Unknown'
})

// Utility functions
const formatTxHash = (hash?: string) =>
  hash ? `${hash.slice(0, 6)}...${hash.slice(-4)}` : ''

const copyToClipboard = async () => {
  if (!transaction.value?.id && !transaction.value?.publicId) return
  try {
    const idToCopy = transaction.value.type === 'deposit' || transaction.value.type === 'withdrawal' 
      ? transaction.value.id.toString() 
      : transaction.value.publicId.toString()
    await navigator.clipboard.writeText(idToCopy)
    copyId.value = true
    setTimeout(() => (copyId.value = false), 2000)
  } catch (err: any) {
    console.error('Clipboard error:', err)
    alert('Failed to copy transaction ID')
  }
}

const copyToClipboardAddress = async () => {
  if (!transaction.value?.address) return
  try {
    await navigator.clipboard.writeText(transaction.value.address)
    copyAddress.value = true
    setTimeout(() => (copyAddress.value = false), 2000)
  } catch (err: any) {
    console.error('Clipboard error:', err)
    alert('Failed to copy address')
  }
}

const formatTransactionDate = (dateString: string): string => {
  if (!dateString) return ''
  
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day} ${hours}:${minutes}`
}


function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()

  const formatTime = (date: Date) =>
    date.toLocaleTimeString(locale.value, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })

  // Today
  if (d.toDateString() === now.toDateString()) {
    return `${$t('todayAt')} ${formatTime(d)}`
  }

  // Yesterday
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) {
    return `${$t('yesterdayAt')} ${formatTime(d)}`
  }

  // Otherwise
  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }

  const parts = new Intl.DateTimeFormat(locale.value, options).formatToParts(d)

  const formatted = parts
    .map((part) => {
      if (part.type === 'month') {
        return part.value.charAt(0).toUpperCase() + part.value.slice(1)
      }
      return part.value
    })
    .join('')

  return formatted
}

async function fetchTransaction() {
  loading.value = true
  error.value = null

  try {
    const idParam = route.params.id
    const type = route.query.type as 'deposit' | 'withdrawal' | 'invoice' | 'check'

    if (!idParam || !type) {
      throw new Error('Transaction ID or type not found')
    }

    // Fetch tokens if not already loaded
    if (!tokenStore.hasTokens) {
      await tokenStore.fetchTokens()
    }

    // Use the store's method to fetch transaction details
    const txData = await historyStore.fetchTransactionDetails(idParam, type, { force: true })

    if (!txData) {
      throw new Error('Transaction not found')
    }

    transaction.value = txData

    // Fetch token data and chains
    if (transaction.value.token) {
      const token = tokenStore.getToken(transaction.value.token)
      if (!token) {
        await tokenStore.fetchTokens({ force: true })
      }

      if (transaction.value.chain) {
        await tokenStore.fetchChains(transaction.value.token)
      }
    }

  } catch (err: any) {
    console.error('Error fetching transaction:', err)
    error.value = err.message || 'Failed to fetch transaction'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchTransaction()
  
  // Update timer every second
  const interval = setInterval(() => {
    now.value = Date.now()
  }, 1000)

  onUnmounted(() => clearInterval(interval))
})
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.3s ease;
}

.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.8);
}

.fade-scale-enter-to {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-from {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-to {
  opacity: 0;
  transform: scale(1.2);
}
</style>