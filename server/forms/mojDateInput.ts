import { format, isValid, parse } from 'date-fns'
import InvalidDateStringError from '../errors/invalidDateStringError'

export default class MojDateInput {
  static parse(
    dateInput: string | undefined,
    label: string = 'date',
  ): { success: true; data: { isoDate: string } } | { success: false; error: Record<'text', string> } {
    const trimmedDateInput = dateInput?.trim()
    if (!trimmedDateInput) {
      return { success: false, error: { text: `Enter or select a ${label}` } }
    }

    const parsedDate = parse(trimmedDateInput, 'd/M/yyyy', new Date())
    if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmedDateInput) || !isValid(parsedDate)) {
      return { success: false, error: { text: `Enter a real ${label} in the correct format. For example, 17/5/2024` } }
    }

    return { success: true, data: { isoDate: format(parsedDate, 'yyyy-MM-dd') } }
  }

  static validate(dateInput: string | undefined, label: string = 'date'): Record<'text', string> | undefined {
    const result = MojDateInput.parse(dateInput, label)
    return result.success === false ? result.error : undefined
  }

  static toIsoDate(dateInput: string): string {
    const result = MojDateInput.parse(dateInput)
    if (!result.success) {
      throw new InvalidDateStringError(`Invalid Date: ${dateInput}`)
    }

    return result.data.isoDate
  }
}
