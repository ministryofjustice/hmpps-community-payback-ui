import { GovUkRadioOrCheckboxOption } from '../@types/user-defined'

export default class GovUkCheckboxes {
  static getOptions = <T>(
    items: Array<T>,
    textKey: keyof T,
    valueKey: keyof T,
    values?: Array<string>,
  ): Array<GovUkRadioOrCheckboxOption> => {
    return items.map(item => {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const value = item[valueKey].toString()
      // strictNullChecks-todo -- From initial strictNullChecks audit
      return { text: item[textKey].toString(), value, checked: values?.includes(value) ?? false }
    })
  }
}
