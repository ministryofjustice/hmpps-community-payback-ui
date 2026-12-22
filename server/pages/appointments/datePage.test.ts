import { IsoDate } from '../../@types/user-defined'
import paths from '../../paths'
import appointmentOutcomeFormFactory from '../../testutils/factories/appointmentOutcomeFormFactory'
import createAppointmentFormFactory from '../../testutils/factories/createAppointmentFormFactory'
import MojDateInput from '../../forms/mojDateInput'
import DateTimeFormats from '../../utils/dateTimeUtils'
import DatePage from './datePage'
import caseDetailsSummaryFactory from '../../testutils/factories/caseDetailsSummaryFactory'
import unpaidWorkDetailsFactory from '../../testutils/factories/unpaidWorkDetailsFactory'
import * as Utils from '../../utils/utils'
import config from '../../config'
import { ViewAppointmentsPage } from './viewAppointmentsPage'

jest.mock('../../forms/mojDateInput')

jest.mock('../../utils/dateTimeUtils', () => ({
  __esModule: true,
  ...jest.requireActual('../../utils/dateTimeUtils'),
}))

describe('DatePage', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  describe('viewData', () => {
    beforeEach(() => {
      jest.spyOn(DateTimeFormats, 'dateObjtoUIDate').mockReturnValue('02/01/2026')
    })

    it.each(['2026-01-01', ''])('should return the date from the body when present', (date: string) => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build({ date: '2026-01-01' })

      const result = page.viewData(form, { date })

      expect(result).toEqual({ date, maxDate: '02/01/2026' })
    })

    it('should return the date from the form when the body value is undefined', () => {
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue('01/01/2026')

      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build({ date: '2026-01-01' })

      const result = page.viewData(form, {})

      expect(DateTimeFormats.isoDateToUIDate).toHaveBeenCalledWith('2026-01-01', { format: 'short' })
      expect(result).toEqual({ date: '01/01/2026', maxDate: '02/01/2026' })
    })

    it.each(['', undefined])(
      'should return date as empty string if neither body or form value is present',
      (date?: string) => {
        const page = new DatePage()
        const form = appointmentOutcomeFormFactory.build({ date })

        const result = page.viewData(form, {})

        expect(result).toEqual({ date: '', maxDate: '02/01/2026' })
      },
    )
  })

  describe('paths', () => {
    it('should return undefined back path as it is the first "form step"', () => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build()

      const result = page.paths({
        pathData: { projectCode: 'P123', appointmentId: '1' },
        form,
      })

      expect(result.backLink).toBe(undefined)
    })

    it('should return the date page as the update path', () => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build()

      const result = page.paths({
        pathData: { projectCode: 'P123', appointmentId: '1' },
        form,
      })

      expect(result.updatePath).toBe(
        paths.appointments.update({ projectCode: 'P123', appointmentId: '1', page: 'date' }),
      )
    })

    it('should include the formId in the update path when provided', () => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build()

      const result = page.paths({
        pathData: { projectCode: 'P123', appointmentId: '1' },
        form,
        formId: 'form-1',
      })

      expect(result.updatePath).toBe(
        `${paths.appointments.update({ projectCode: 'P123', appointmentId: '1', page: 'date' })}?form=form-1`,
      )
    })
  })

  describe('next', () => {
    it('should return the choose supervisor page path', () => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build()

      const result = page.next({ pathData: { projectCode: 'P123', appointmentId: '1' }, form })

      expect(result).toBe(
        paths.appointments.update({ projectCode: 'P123', appointmentId: '1', page: 'choose-supervisor' }),
      )
    })

    it('should include the formId in the path when provided', () => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build()

      const result = page.next({ pathData: { projectCode: 'P123', appointmentId: '1' }, form, formId: 'form-1' })

      expect(result).toBe(
        `${paths.appointments.update({ projectCode: 'P123', appointmentId: '1', page: 'choose-supervisor' })}?form=form-1`,
      )
    })

    it('should return the region page path when the form has showRegionQuestion set', () => {
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build({ options: { showRegionQuestion: true } })

      const result = page.next({ pathData: { projectCode: 'P123', appointmentId: '1' }, form })

      expect(result).toBe(paths.appointments.update({ projectCode: 'P123', appointmentId: '1', page: 'region' }))
    })

    it('should return the choose supervisor page path when no form is provided', () => {
      const page = new DatePage()

      const result = page.next({ pathData: { projectCode: 'P123', appointmentId: '1' } })

      expect(result).toBe(
        paths.appointments.update({ projectCode: 'P123', appointmentId: '1', page: 'choose-supervisor' }),
      )
    })
  })

  describe('validationErrors', () => {
    it('should return no errors when the date is valid', () => {
      jest
        .spyOn(MojDateInput, 'validate')
        .mockReturnValue({ hasErrors: false, data: { date: '2026-02-02' as IsoDate } })
      const page = new DatePage()

      const { hasErrors, errors, errorSummary } = page.validationErrors({ date: '02/02/2026' })

      expect(MojDateInput.validate).toHaveBeenCalledWith('02/02/2026')
      expect(hasErrors).toBe(false)
      expect(errors).toEqual({})
      expect(errorSummary).toEqual([])
    })

    it('should return an error when the date is invalid', () => {
      const dateError = { text: 'Enter a real date in the correct format. For example, 17/5/2024' }
      jest.spyOn(MojDateInput, 'validate').mockReturnValue({ hasErrors: true, error: dateError })
      const page = new DatePage()

      const { hasErrors, errors, errorSummary } = page.validationErrors({ date: 'invalid' })

      expect(hasErrors).toBe(true)
      expect(errors).toEqual({ date: dateError })
      expect(errorSummary).toEqual([
        { text: dateError.text, href: '#date', attributes: { 'data-cy-error-date': dateError.text } },
      ])
    })

    it('should return an error when the date is in the future', () => {
      jest.restoreAllMocks()

      jest
        .spyOn(MojDateInput, 'validate')
        .mockReturnValue({ hasErrors: false, data: { date: '2026-02-02' as IsoDate } })

      const page = new DatePage()

      const futureDate = DateTimeFormats.getTodaysDatePlusDays(10).formattedDate

      const req = {
        body: {
          date: DateTimeFormats.isoDateToUIDate(futureDate, { format: 'short' }),
        },
      }
      expect(page.validationErrors(req.body).errors).toEqual({
        date: { text: 'The date must be today or in the past' },
      })
    })
  })

  describe('updateForm', () => {
    it('should return the form with the latest date', () => {
      jest.spyOn(MojDateInput, 'toIsoDate').mockReturnValue('2026-02-02' as IsoDate)
      const page = new DatePage()
      const form = appointmentOutcomeFormFactory.build({ date: '2026-01-01' })

      const result = page.getForm(form, { date: '02/02/2026' })

      expect(MojDateInput.toIsoDate).toHaveBeenCalledWith('02/02/2026')
      expect(result).toEqual({ ...form, date: '2026-02-02' })
    })
  })

  describe('getBackPath', () => {
    it('should throw when no offender summary is provided', () => {
      const page = new DatePage()
      const form = createAppointmentFormFactory.build({ options: { showPersonQuestions: true } })

      expect(() => page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1' })).toThrow(
        'Back path not implemented for cases without a person selected',
      )
    })

    describe('when not showing person questions', () => {
      it('should return the person choose appointment page path when the choose appointment type flag is enabled', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          chooseAppointmentTypeEnabled: true,
        })
        const page = new DatePage()
        const form = createAppointmentFormFactory.build({
          originalParams: { crn: 'X123456', deliusEventNumber: '1' },
        })

        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('path')

        const result = page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1' })

        expect(result).toBe('path')
        expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
          paths.people.createAppointment({ crn: 'X123456', deliusEventNumber: '1' }),
          form.originalPath,
        )
      })

      it('should return the person appointments path when the choose appointment type flag is disabled', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          chooseAppointmentTypeEnabled: false,
        })
        const page = new DatePage()
        const form = createAppointmentFormFactory.build({
          originalParams: { crn: 'X123456', deliusEventNumber: '1' },
        })

        jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue('path')

        const result = page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1' })

        expect(result).toBe('path')
        expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
          paths.people.appointments({
            crn: 'X123456',
            deliusEventNumber: '1',
            appointmentSection: ViewAppointmentsPage.defaultSection,
          }),
          form.originalPath,
        )
      })

      it('should throw when crn is missing', () => {
        const page = new DatePage()
        const form = createAppointmentFormFactory.build({ originalParams: { deliusEventNumber: '1' } })

        expect(() => page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1' })).toThrow(
          'Path requires a crn and deliusEventNumber when navigating back to a person',
        )
      })

      it('should throw when deliusEventNumber is missing', () => {
        const page = new DatePage()
        const form = createAppointmentFormFactory.build({ originalParams: { crn: 'X123456' } })

        expect(() => page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1' })).toThrow(
          'Path requires a crn and deliusEventNumber when navigating back to a person',
        )
      })
    })

    describe('when showing person questions', () => {
      describe('given an offender with multiple requirements', () => {
        const offenderSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(2),
        })

        it('should return the individual project requirement path when project type is INDIVIDUAL', () => {
          const page = new DatePage()
          const form = createAppointmentFormFactory.build({
            crn: 'X123456',
            options: { showPersonQuestions: true },
            originalParams: { projectCode: 'P123' },
          })

          const result = page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1', offenderSummary })

          expect(result).toBe(
            `${paths.projects.create.requirement({ projectCode: 'P123', crn: 'X123456' })}?form=form-1`,
          )
        })

        it('should return the session requirement path when project type is not INDIVIDUAL', () => {
          const page = new DatePage()
          const form = createAppointmentFormFactory.build({
            crn: 'X123456',
            options: { showPersonQuestions: true },
            originalParams: { projectCode: 'P123', date: '2026-08-06' },
          })

          const result = page.getBackPath({ form, projectTypeGroup: 'GROUP', formId: 'form-1', offenderSummary })

          expect(result).toBe(
            `${paths.sessions.create.requirement({ projectCode: 'P123', date: '2026-08-06', crn: 'X123456' })}?form=form-1`,
          )
        })
      })

      describe('given an offender with 1 requirement', () => {
        const offenderSummary = caseDetailsSummaryFactory.build({
          unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(1),
        })

        it('should return the individual project find-a-person path when project type is INDIVIDUAL', () => {
          const page = new DatePage()
          const form = createAppointmentFormFactory.build({
            options: { showPersonQuestions: true },
            originalParams: { projectCode: 'P123' },
          })

          const result = page.getBackPath({ form, projectTypeGroup: 'INDIVIDUAL', formId: 'form-1', offenderSummary })

          expect(result).toBe(`${paths.projects.create.findAPerson({ projectCode: 'P123' })}?form=form-1`)
        })

        it('should return the session find-a-person path when project type is not INDIVIDUAL', () => {
          const page = new DatePage()
          const form = createAppointmentFormFactory.build({
            options: { showPersonQuestions: true },
            originalParams: { projectCode: 'P123', date: '2026-08-06' },
          })

          const result = page.getBackPath({ form, projectTypeGroup: 'GROUP', formId: 'form-1', offenderSummary })

          expect(result).toBe(
            `${paths.sessions.create.findAPerson({ projectCode: 'P123', date: '2026-08-06' })}?form=form-1`,
          )
        })
      })
    })
  })
})
