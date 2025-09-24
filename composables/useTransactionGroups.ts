interface TransactionGroup {
  date: string
  displayDate: string
  transactions: TransactionGroup[]
}

export const useTransactionGroups = () => {

  const formatDateHeader = (dateStr: string): string => {
    const date = new Date(dateStr)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const dateKey = date.toISOString().split('T')[0]
    const todayKey = today.toISOString().split('T')[0]
    const yesterdayKey = yesterday.toISOString().split('T')[0]

    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'long' }).toUpperCase()
  }

  /** Group transactions by date and sort by newest first */
  const groupByDate = (transactions: TransactionGroup[]): TransactionGroup[] => {
    const groupsMap: Record<string, TransactionGroup[]> = {}

    for (const tx of transactions) {
      const dateKey = new Date(tx.date).toISOString().split('T')[0]
      if (!groupsMap[dateKey]) groupsMap[dateKey] = []
      groupsMap[dateKey].push(tx)
    }

    return Object.entries(groupsMap)
      .map(([date, txs]) => ({
        date,
        displayDate: formatDateHeader(date),
        transactions: txs,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  return {
    groupByDate,
    formatDateHeader,
  }
}
