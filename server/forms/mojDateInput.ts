import { format, isValid, parse } from 'date-fns'
import InvalidDateStringError from '../errors/invalidDateStringError'
import { IsoDate } from '../@types/user-defined'

type MojDateInputValidationResult =
  { hasErrors: false; data: { date: IsoDate } } | { hasErrors: true; error: Record<'text', string> }

export default class MojDateInput {
  static validate(dateInput: string | undefined, label: string = 'date'): MojDateInputValidationResult {
    return MojDateInput.validationResult(dateInput, label)
  }

  static toIsoDate(dateInput: string): IsoDate {
    const result = MojDateInput.validationResult(dateInput)
    if (result.hasErrors === true) {
      throw new InvalidDateStringError(`Invalid Date: ${dateInput}`)
    }

    return result.data.date
  }

  private static validationResult(dateInput: string | undefined, label: string = 'date'): MojDateInputValidationResult {
    const trimmedDateInput = dateInput?.trim()
    if (!trimmedDateInput) {
      return { hasErrors: true, error: { text: `Enter or select a ${label}` } }
    }

    const parsedDate = parse(trimmedDateInput, 'd/M/yyyy', new Date())
    if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmedDateInput) || !isValid(parsedDate)) {
      return { hasErrors: true, error: { text: `Enter a real ${label} in the correct format. For example, 17/5/2024` } }
    }

    return { hasErrors: false, data: { date: format(parsedDate, 'yyyy-MM-dd') as IsoDate } }
  }
}
