interface TransactionGroup {
  date: string
  displayDate: string
  transactions: TransactionGroup[]
}

import { useI18n } from 'vue-i18n'
export function useTransactionGroups() {
  const { locale, t } = useI18n()
  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)
  const formatGroupDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()

    if (date.toDateString() === now.toDateString()) return `${t('today')}`
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString())
      return `${t('yesterday')}`

    const day = date.getDate()
    const month = date.toLocaleString(locale.value, { month: 'long' })
    return `${day}` + ' ' + capitalize(`${month}`)
  }

  const groupByDate = (transactions: any[]) => {
    if (!transactions?.length) return []

    const groups = transactions.reduce((acc: any[], tx: any) => {
      const date = new Date(tx.date).toDateString()
      const existingGroup = acc.find((g) => g.date === date)

      if (existingGroup) {
        existingGroup.transactions.push(tx)
      } else {
        acc.push({
          date,
          displayDate: formatGroupDate(tx.date),
          transactions: [tx],
        })
      }

      return acc
    }, [])

    // Sort groups by date (newest first)
    return groups.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )
  }

  return {
    groupByDate,
  }
}
