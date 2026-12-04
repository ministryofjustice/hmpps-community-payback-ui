import { ObjectWithDateParts } from '../@types/user-defined'
import GovukFrontendDateInput from './GovukFrontendDateInput'

describe('GovUkFrontendDateInput', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  describe('getDateItems', () => {
    it('returns a list of date items', () => {
      const query = {
        'date-day': '09',
        'date-month': '10',
        'date-year': '2025',
        'another-day': '22',
      }

      expect(GovukFrontendDateInput.getDateItems(query, 'date')).toEqual([
        {
          name: 'day',
          classes: 'govuk-input--width-2',
          value: '09',
        },
        {
          name: 'month',
          classes: 'govuk-input--width-2',
          value: '10',
        },
        {
          name: 'year',
          classes: 'govuk-input--width-4',
          value: '2025',
        },
      ])
    })

    it('includes error styles when `hasError` is true', () => {
      const query = {
        'date-day': '09',
        'date-month': '10',
        'date-year': '2025',
        'another-day': '22',
      }

      const hasError = true

      expect(GovukFrontendDateInput.getDateItems(query, 'date', hasError)).toEqual([
        {
          name: 'day',
          classes: 'govuk-input--width-2 govuk-input--error',
          value: '09',
        },
        {
          name: 'month',
          classes: 'govuk-input--width-2 govuk-input--error',
          value: '10',
        },
        {
          name: 'year',
          classes: 'govuk-input--width-4 govuk-input--error',
          value: '2025',
        },
      ])
    })
  })

  describe('getDateItemsFromStructuredDate', () => {
    it('returns a list of date items', () => {
      const date = { day: '09', month: '10', year: '2025', formattedDate: '2025-01-01' }

      expect(GovukFrontendDateInput.getDateItemsFromStructuredDate(date)).toEqual([
        {
          name: 'day',
          classes: 'govuk-input--width-2',
          value: '09',
        },
        {
          name: 'month',
          classes: 'govuk-input--width-2',
          value: '10',
        },
        {
          name: 'year',
          classes: 'govuk-input--width-4',
          value: '2025',
        },
      ])
    })

    it('includes error styles when `hasError` is true', () => {
      const date = { day: '09', month: '10', year: '2025', formattedDate: '2025-01-01' }
      const hasError = true

      expect(GovukFrontendDateInput.getDateItemsFromStructuredDate(date, hasError)).toEqual([
        {
          name: 'day',
          classes: 'govuk-input--width-2 govuk-input--error',
          value: '09',
        },
        {
          name: 'month',
          classes: 'govuk-input--width-2 govuk-input--error',
          value: '10',
        },
        {
          name: 'year',
          classes: 'govuk-input--width-4 govuk-input--error',
          value: '2025',
        },
      ])
    })
  })

  describe('dateIsComplete', () => {
    it('returns true if the date is complete', () => {
      const date = {
        'field-day': '12',
        'field-month': '1',
        'field-year': '2022',
      }

      expect(GovukFrontendDateInput.dateIsComplete(date, 'field')).toEqual(true)
    })

    it('returns false if the date is blank', () => {
      const date = {
        'field-day': '',
        'field-month': '',
        'field-year': '',
      }

      expect(GovukFrontendDateInput.dateIsComplete(date, 'field')).toEqual(false)
    })

    it('returns false if a partial date is entered', () => {
      const date = {
        'field-day': '12',
        'field-month': '1',
        'field-year': '',
      }

      expect(GovukFrontendDateInput.dateIsComplete(date, 'field')).toEqual(false)
    })

    it('ignores irrelevant fields', () => {
      const date = {
        'field-day': '12',
        'field-month': '1',
        'field-year': '2022',
        'otherField-day': undefined,
        'otherField-month': undefined,
        'otherField-year': undefined,
      } as ObjectWithDateParts<'field'>

      expect(GovukFrontendDateInput.dateIsComplete(date, 'field')).toEqual(true)
    })
  })

  describe('dateIsValid', () => {
    it('returns true when the date is valid', () => {
      const date = {
        'date-year': '2022',
        'date-month': '12',
        'date-day': '11',
      }

      const result = GovukFrontendDateInput.dateIsValid(date, 'date')

      expect(result).toEqual(true)
    })

    it('returns false when the date is invalid', () => {
      const obj: ObjectWithDateParts<'date'> = {
        'date-year': '99',
        'date-month': '99',
        'date-day': '99',
      }

      const result = GovukFrontendDateInput.dateIsValid(obj, 'date')

      expect(result).toEqual(false)
    })

    it('returns false when the year is not 4 digits', () => {
      const obj: ObjectWithDateParts<'date'> = {
        'date-year': '22',
        'date-month': '12',
        'date-day': '11',
      }

      const result = GovukFrontendDateInput.dateIsValid(obj, 'date')

      expect(result).toEqual(false)
    })

    it('returns false when empty object passed in', () => {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const result = GovukFrontendDateInput.dateIsValid(undefined, 'date')

      expect(result).toEqual(false)
    })
  })

  describe('getStructuredDate', () => {
    it.each([
      ['1', '01', '2', '02'],
      ['30', '30', '12', '12'],
    ])(
      'returns a structured date from date input items',
      (queryDay: string, formattedDay: string, queryMonth: string, formattedMonth: string) => {
        const query = {
          'date-day': queryDay,
          'date-month': queryMonth,
          'date-year': '2025',
          'another-day': '22',
        }

        const result = GovukFrontendDateInput.getStructuredDate(query, 'date')

        expect(result).toEqual({
          day: formattedDay,
          month: formattedMonth,
          year: '2025',
          formattedDate: '',
        })
      },
    )

    it('returns a structured date with formatted date when includeFormattedDate is true', () => {
      const query = {
        'date-day': '15',
        'date-month': '1',
        'date-year': '2025',
      }

      const result = GovukFrontendDateInput.getStructuredDate(query, 'date', true)

      expect(result).toEqual({
        day: '15',
        month: '01',
        year: '2025',
        formattedDate: '15 January 2025',
      })
    })
  })

  describe('dateIsInTheFuture', () => {
    it('returns true if date is in the future', () => {
      const date = {
        'date-day': '15',
        'date-month': '01',
        'date-year': '9999',
      }

      const result = GovukFrontendDateInput.dateIsInTheFuture(date, 'date')

      expect(result).toBe(true)
    })

    it('returns false if date is in the past', () => {
      const date = {
        'date-day': '15',
        'date-month': '01',
        'date-year': '2020',
      }

      const result = GovukFrontendDateInput.dateIsInTheFuture(date, 'date')

      expect(result).toBe(false)
    })

    it('returns false if date is today', () => {
      const today = new Date()
      const date = {
        'date-day': String(today.getDate()).padStart(2, '0'),
        'date-month': String(today.getMonth() + 1).padStart(2, '0'),
        'date-year': String(today.getFullYear()),
      }

      const result = GovukFrontendDateInput.dateIsInTheFuture(date, 'date')

      expect(result).toBe(false)
    })
  })

  describe('dateIsOnOrAfterDate', () => {
    it('returns true if dates are the same', () => {
      const date = {
        'date-day': '15',
        'date-month': '01',
        'date-year': '2020',
      }

      const dateToCompare = '2020-01-15'

      const result = GovukFrontendDateInput.dateIsOnOrAfterDate(date, 'date', dateToCompare)

      expect(result).toBe(true)
    })

    it('returns true if date is after date to compare', () => {
      const date = {
        'date-day': '16',
        'date-month': '01',
        'date-year': '2020',
      }

      const dateToCompare = '2020-01-15'

      const result = GovukFrontendDateInput.dateIsOnOrAfterDate(date, 'date', dateToCompare)

      expect(result).toBe(true)
    })

    it('returns false if date is before date to compare', () => {
      const date = {
        'date-day': '14',
        'date-month': '01',
        'date-year': '2020',
      }

      const dateToCompare = '2020-01-15'

      const result = GovukFrontendDateInput.dateIsOnOrAfterDate(date, 'date', dateToCompare)

      expect(result).toBe(false)
    })
  })
})
