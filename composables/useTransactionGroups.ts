interface TransactionGroup {
  date: string
  displayDate: string
  transactions: TransactionUI[]
}

export const useTransactionGroups = () => {
  const groupByDate = (transactions: TransactionUI[]): TransactionGroup[] => {
    const groups = transactions.reduce((acc, tx) => {
      const date = new Date(tx.date)
      const dateKey = date.toISOString().split('T')[0]
      
      if (!acc[dateKey]) {
        acc[dateKey] = []
      }
      acc[dateKey].push(tx)
      return acc
    }, {} as Record<string, TransactionUI[]>)

    return Object.entries(groups)
      .map(([date, txs]) => ({
        date,
        displayDate: formatDateHeader(date),
        transactions: txs
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  const formatDateHeader = (dateStr: string): string => {
    const date = new Date(dateStr)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (dateStr === today.toISOString().split('T')[0]) {
      return 'TODAY'
    }
    if (dateStr === yesterday.toISOString().split('T')[0]) {
      return 'YESTERDAY'
    }
    
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long'
    }).toUpperCase()
  }

  return {
    groupByDate
  }
}