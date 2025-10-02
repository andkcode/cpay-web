interface TransactionGroup {
  date: string
  displayDate: string
  transactions: TransactionGroup[]
}

export function useTransactionGroups() {
  const formatGroupDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()

    // Check if today
    if (date.toDateString() === now.toDateString()) {
      return 'Today'
    }

    // Check if yesterday
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    }

    // For older dates
    const day = date.getDate()
    const month = date.toLocaleString('en-US', { month: 'short' })
    return `${day} ${month}`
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
