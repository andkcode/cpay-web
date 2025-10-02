import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useTransactionGroups } from '@/composables/useTransactionGroupsApi'

describe('useTransactionGroups', () => {
  let composable: ReturnType<typeof useTransactionGroups>
  const fixedNow = new Date('2025-10-01T12:00:00Z')

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(fixedNow)
    composable = useTransactionGroups()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('groupByDate', () => {
    it('should return empty array if no transactions', () => {
      expect(composable.groupByDate([])).toEqual([])
      expect(composable.groupByDate(undefined as any)).toEqual([])
      expect(composable.groupByDate(null as any)).toEqual([])
    })

    it('should group transactions by Today', () => {
      const tx = { id: 1, date: '2025-10-01T09:00:00Z' }
      const result = composable.groupByDate([tx])

      expect(result).toHaveLength(1)
      expect(result[0].displayDate).toBe('Today')
      expect(result[0].transactions).toEqual([tx])
    })

    it('should group transactions by Yesterday', () => {
      const tx = { id: 1, date: '2025-09-30T10:00:00Z' }
      const result = composable.groupByDate([tx])

      expect(result).toHaveLength(1)
      expect(result[0].displayDate).toBe('Yesterday')
    })

    it('should group transactions by older date with correct format', () => {
      const tx = { id: 1, date: '2025-09-20T15:00:00Z' }
      const result = composable.groupByDate([tx])

      expect(result).toHaveLength(1)
      expect(result[0].displayDate).toBe('20 Sep')
    })

    it('should group multiple transactions on the same date', () => {
      const tx1 = { id: 1, date: '2025-09-20T10:00:00Z' }
      const tx2 = { id: 2, date: '2025-09-20T20:00:00Z' }
      const result = composable.groupByDate([tx1, tx2])

      expect(result).toHaveLength(1)
      expect(result[0].transactions).toHaveLength(2)
      expect(result[0].transactions).toEqual([tx1, tx2])
    })

    it('should group transactions by multiple dates and sort newest first', () => {
      const tx1 = { id: 1, date: '2025-09-20T10:00:00Z' }
      const tx2 = { id: 2, date: '2025-09-30T10:00:00Z' } // Yesterday
      const tx3 = { id: 3, date: '2025-10-01T11:00:00Z' } // Today

      const result = composable.groupByDate([tx1, tx2, tx3])

      expect(result).toHaveLength(3)
      expect(result[0].displayDate).toBe('Today')
      expect(result[1].displayDate).toBe('Yesterday')
      expect(result[2].displayDate).toBe('20 Sep')
    })

    it('should handle unordered transactions and still return sorted groups', () => {
      const tx1 = { id: 1, date: '2025-09-20T10:00:00Z' }
      const tx2 = { id: 2, date: '2025-10-01T11:00:00Z' } // Today
      const tx3 = { id: 3, date: '2025-09-30T10:00:00Z' } // Yesterday

      const result = composable.groupByDate([tx1, tx3, tx2])

      expect(result.map((g) => g.displayDate)).toEqual([
        'Today',
        'Yesterday',
        '20 Sep',
      ])
    })
  })
})
