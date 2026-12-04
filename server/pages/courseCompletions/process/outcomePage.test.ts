import config from '../../../config'
import paths from '../../../paths'
import courseCompletionFactory from '../../../testutils/factories/courseCompletionFactory'
import courseCompletionFormFactory from '../../../testutils/factories/courseCompletionFormFactory'
import { pathWithQuery } from '../../../utils/utils'
import OutcomePage from './outcomePage'
import pathMap from './pathMap'
import GovukFrontendDateInput from '../../../forms/GovukFrontendDateInput'
import unpaidWorkDetailsFactory from '../../../testutils/factories/unpaidWorkDetailsFactory'
import UnpaidWorkUtils from '../../../utils/unpaidWorkUtils'
import HoursAndMinutesInput from '../../../forms/hoursAndMinutesInput'

describe('OutcomePage', () => {
  const pageName = 'outcome'
  const nextPath = pathMap[pageName].next
  const backPath = pathMap[pageName].back
  let page: OutcomePage
  beforeEach(() => {
    jest.resetAllMocks()
    page = new OutcomePage()
  })

  describe('nextPath', () => {
    it('returns the next page path', () => {
      const id = '1'
      const result = page.nextPath(id, undefined)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      expect(result).toBe(paths.courseCompletions.process({ page: nextPath, id }))
    })

    it('includes form parameter if provided', () => {
      const id = '1'
      const form = '23'
      const result = page.nextPath(id, form)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      expect(result).toBe(pathWithQuery(paths.courseCompletions.process({ page: nextPath, id }), { form }))
    })
  })

  describe('viewData', () => {
    it('returns view data for appointments', () => {
      const courseCompletion = courseCompletionFactory.build({ firstName: 'Mary', lastName: 'Smith' })
      const expectedPerson = 'Mary Smith'

      const result = page.viewData(courseCompletion)

      expect(result).toEqual({
        communityCampusPerson: { name: expectedPerson },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        backLink: `${paths.courseCompletions.process({ page: backPath, id: courseCompletion.id })}?backQuery=fromOutcome`,
        updatePath: paths.courseCompletions.process({ page: pageName, id: courseCompletion.id }),
        courseName: courseCompletion.courseName,
        unableToCreditTimePath: pathWithQuery(paths.courseCompletions.unableToCreditTime({ id: courseCompletion.id }), {
          backPage: 'outcome',
        }),
      })
    })

    it('includes paths with form id if provided', () => {
      const courseCompletion = courseCompletionFactory.build({ firstName: 'Mary', lastName: 'Smith' })
      const form = '23'

      const result = page.viewData(courseCompletion, form)

      expect(result.backLink).toEqual(
        // strictNullChecks-todo -- From initial strictNullChecks audit
        pathWithQuery(paths.courseCompletions.process({ page: backPath, id: courseCompletion.id }), {
          form,
          backQuery: 'fromOutcome',
        }),
      )

      expect(result.updatePath).toEqual(
        pathWithQuery(paths.courseCompletions.process({ page: pageName, id: courseCompletion.id }), { form }),
      )
    })
  })

  describe('formData', () => {
    it('returns copy of form data with provided outcome', () => {
      const form = courseCompletionFormFactory.build()
      const timeToCredit = { hours: '1', minutes: '30' }
      const dateBody = { 'date-day': '01', 'date-month': '05', 'date-year': '2025' }
      const notes = 'Some note'
      const isSensitive = 'yes'

      const result = page.getFormData(form, { ...timeToCredit, ...dateBody, notes, isSensitive })
      expect(result).toEqual({ ...form, ...dateBody, timeToCredit, notes, isSensitive })
    })
  })

  describe('validationErrors', () => {
    it('returns no errors if valid body', () => {
      const result = page.validationErrors({
        hours: '2',
        minutes: '20',
        'date-day': '01',
        'date-month': '05',
        'date-year': '2025',
      })
      expect(result.errors).toEqual({})
      expect(result.hasErrors).toBe(false)
    })

    describe('validating total time is less than 24 hours', () => {
      beforeEach(() => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          courseCompletionsOver24HoursEnabled: false,
        })
      })

      it('does not return an error when over 24 hours is enabled', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          courseCompletionsOver24HoursEnabled: true,
        })
        const result = page.validationErrors({
          hours: '25',
          minutes: '26',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({})
      })

      it('returns an error if hours is exactly 24', () => {
        const result = page.validationErrors({
          hours: '24',
          minutes: '0',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({
          hours: { text: 'Total time must be less than 24 hours' },
        })
        expect(result.hasErrors).toBe(true)
      })

      it('returns an error if hours is greater than 24', () => {
        const result = page.validationErrors({
          hours: '25',
          minutes: '26',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({
          hours: { text: 'Total time must be less than 24 hours' },
        })
        expect(result.hasErrors).toBe(true)
      })

      it('returns an error at 23:59', () => {
        const result = page.validationErrors({
          hours: '23',
          minutes: '59',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({
          hours: { text: 'Total time must be less than 24 hours' },
        })
        expect(result.hasErrors).toBe(true)
      })

      it('returns no error at 23:58', () => {
        const result = page.validationErrors({
          hours: '23',
          minutes: '58',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({})
        expect(result.hasErrors).toBe(false)
      })

      it('returns the regular hours error if no hours specified', () => {
        const result = page.validationErrors({
          hours: '',
          minutes: '',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({ hours: { text: 'Enter hours and minutes for credited hours' } })
        expect(result.hasErrors).toBe(true)
      })

      it('returns the regular hours error if invalid hours specified', () => {
        const result = page.validationErrors({
          hours: 'xxx',
          minutes: '',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
        })
        expect(result.errors).toEqual({ hours: { text: 'Enter valid hours for credited hours, for example 2' } })
        expect(result.hasErrors).toBe(true)
      })
    })

    describe('hours and minutes', () => {
      it('should not return error for hours or minutes if no validation errors', () => {
        const body = { hours: '2' }
        jest.spyOn(HoursAndMinutesInput, 'validationErrors').mockReturnValue({})
        const result = page.validationErrors(body).errors
        expect(result.hours).toBeUndefined()
        expect(result.minutes).toBeUndefined()
      })

      it('should return error for hours and minutes if validation errors', () => {
        const hoursError = { text: 'hours error' }
        const minutesError = { text: 'minutes error' }
        const body = { minutes: 't' }
        jest
          .spyOn(HoursAndMinutesInput, 'validationErrors')
          .mockReturnValue({ hours: hoursError, minutes: minutesError })

        const result = page.validationErrors(body)
        expect(result.errors.minutes).toEqual(minutesError)
        expect(result.errors.hours).toEqual(hoursError)
        expect(result.hasErrors).toBe(true)
        expect(HoursAndMinutesInput.validationErrors).toHaveBeenCalledWith(body, 'credited hours')
      })
    })

    describe('appointment date', () => {
      it('should return no errors if valid complete date', () => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(true)
        jest.spyOn(GovukFrontendDateInput, 'dateIsValid').mockReturnValue(true)
        const result = page.validationErrors({
          'date-day': '15',
          'date-month': '03',
          'date-year': '2026',
        })

        expect(result.errors['date-day']).toBeUndefined()
      })

      it('should return error if date is incomplete', () => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(false)
        const result = page.validationErrors({
          'date-day': '15',
          'date-month': '',
          'date-year': '2026',
        })

        expect(result.errors['date-day']).toEqual({
          text: 'Appointment date must include a day, month and year',
        })
        expect(result.hasErrors).toBe(true)
      })

      it('should return error if date is invalid', () => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(true)
        jest.spyOn(GovukFrontendDateInput, 'dateIsValid').mockReturnValue(false)
        const result = page.validationErrors({
          'date-day': '31',
          'date-month': '02',
          'date-year': '2026',
          hours: '1',
          minutes: '30',
        })

        expect(result.errors['date-day']).toEqual({
          text: 'Appointment date must be a valid date',
        })
        expect(result.hasErrors).toBe(true)
      })
    })

    describe('notes', () => {
      it.each([undefined, ''])('should return no errors if notes is undefined or empty', (notes?: string) => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(true)
        jest.spyOn(GovukFrontendDateInput, 'dateIsValid').mockReturnValue(true)
        const result = page.validationErrors({ notes })
        expect(result.errors.notes).toBeUndefined()
      })

      it.each([3999, 4000])('should return no errors if notes is %d characters', (notesCount: number) => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(true)
        jest.spyOn(GovukFrontendDateInput, 'dateIsValid').mockReturnValue(true)
        const notes = 'a'.repeat(notesCount)
        const result = page.validationErrors({
          notes,
        })
        expect(result.errors.notes).toBeUndefined()
      })

      it('should return an error if notes exceeds 4000 characters', () => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(true)
        jest.spyOn(GovukFrontendDateInput, 'dateIsValid').mockReturnValue(true)
        const notes = 'a'.repeat(4001)
        const result = page.validationErrors({
          hours: '2',
          minutes: '20',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
          notes,
        })
        expect(result.errors.notes).toEqual({
          text: 'Notes must be 4000 characters or less',
        })
        expect(result.hasErrors).toBe(true)
      })

      it.each(['<', '>'])('should return an error if notes contains disallowed character %s', (character: string) => {
        jest.spyOn(GovukFrontendDateInput, 'dateIsComplete').mockReturnValue(true)
        jest.spyOn(GovukFrontendDateInput, 'dateIsValid').mockReturnValue(true)
        const notes = 'a'.repeat(100) + character
        const result = page.validationErrors({
          hours: '2',
          minutes: '20',
          'date-day': '01',
          'date-month': '05',
          'date-year': '2025',
          notes,
        })
        expect(result.errors.notes).toEqual({
          text: 'Remove any < and > characters from the notes',
        })
        expect(result.hasErrors).toBe(true)
      })
    })
  })

  describe('requirementDetailsItems', () => {
    it('returns formatted unpaid work hours details when matching event is found', () => {
      const mockResult = {
        totalHoursOrdered: '3 hours 0 minutes',
        maximumEteHours: '1 hour 30 minutes',
        eteHoursCredited: '1 hour 0 minutes',
        eteHoursRemaining: '30 minutes',
        totalHoursRemaining: '2 hours 0 minutes',
        totalHoursCompleted: '1 hour',
      }

      jest.spyOn(UnpaidWorkUtils, 'unpaidWorkHoursDetails').mockReturnValue(mockResult)

      const unpaidWorkDetails = [
        unpaidWorkDetailsFactory.build({ eventNumber: 1 }),
        unpaidWorkDetailsFactory.build({ eventNumber: 2 }),
      ]

      const result = page.requirementDetailsItems(unpaidWorkDetails, 2)

      expect(result).toEqual(mockResult)
      expect(UnpaidWorkUtils.unpaidWorkHoursDetails).toHaveBeenCalledWith(unpaidWorkDetails[1])
    })

    it('returns undefined when no matching event is found', () => {
      jest.spyOn(UnpaidWorkUtils, 'unpaidWorkHoursDetails')

      const unpaidWorkDetails = [unpaidWorkDetailsFactory.build({ eventNumber: 1 })]

      const result = page.requirementDetailsItems(unpaidWorkDetails, 999)

      expect(result).toBeUndefined()
      expect(UnpaidWorkUtils.unpaidWorkHoursDetails).not.toHaveBeenCalled()
    })

    it('returns undefined when no event number is provided', () => {
      jest.spyOn(UnpaidWorkUtils, 'unpaidWorkHoursDetails')

      const unpaidWorkDetails = [unpaidWorkDetailsFactory.build({ eventNumber: 1 })]

      const result = page.requirementDetailsItems(unpaidWorkDetails, undefined)

      expect(result).toBeUndefined()
      expect(UnpaidWorkUtils.unpaidWorkHoursDetails).not.toHaveBeenCalled()
    })
  })
})
