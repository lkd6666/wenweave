import dayjs, { type Dayjs } from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)

const BEIJING_OFFSET_MINUTES = 480

/** Legacy ISO timestamps without an offset are UTC unless the caller supplies a wall-clock offset. */
function timestamp(value: string, naiveOffset = 'Z'): Date {
  const isNaive = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
  return new Date(isNaive ? `${value.replace(' ', 'T')}${naiveOffset}` : value)
}

export function beijingDate(value: string | Date): Dayjs {
  return dayjs.utc(typeof value === 'string' ? timestamp(value) : value).utcOffset(BEIJING_OFFSET_MINUTES)
}

export function formatBeijingTime(
  value: string | null | undefined,
  format = 'YYYY/MM/DD HH:mm:ss',
): string {
  if (!value) return '—'
  const date = beijingDate(value)
  return date.isValid() ? date.format(format) : value
}

/** DatePicker selections are wall-clock values in Beijing, regardless of device timezone. */
export function beijingSelectionToIso(value: unknown): string | undefined {
  if (!dayjs.isDayjs(value) || !value.isValid()) return undefined
  return timestamp(value.format('YYYY-MM-DDTHH:mm:ss.SSS'), '+08:00').toISOString()
}

export function beijingPickerValue(value: string | Date): Dayjs {
  return dayjs.utc(beijingDate(value).format('YYYY-MM-DDTHH:mm:ss.SSS'))
}
