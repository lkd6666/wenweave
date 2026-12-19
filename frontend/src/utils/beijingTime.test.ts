import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { beijingPickerValue, beijingSelectionToIso, formatBeijingTime } from './beijingTime'

describe('Beijing timestamps', () => {
  it('renders UTC, naive UTC and explicit offsets as the same instant', () => {
    for (const value of ['2026-12-16T16:05:00', '2026-12-16T16:05:00Z', '2026-12-17T00:05:00+08:00']) {
      expect(formatBeijingTime(value)).toBe('2026/12/17 00:05:00')
    }
  })

  it('treats selections as Beijing wall time and round trips an existing expiry', () => {
    expect(beijingSelectionToIso(dayjs('2026-12-17T00:05:00'))).toBe('2026-12-16T16:05:00.000Z')
    const value = beijingPickerValue('2026-12-16T16:05:00Z')
    expect(value.format('YYYY-MM-DD HH:mm')).toBe('2026-12-17 00:05')
    expect(beijingSelectionToIso(value)).toBe('2026-12-16T16:05:00.000Z')
  })
})
