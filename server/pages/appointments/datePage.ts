import { parse } from 'date-fns'
import { CommonCaseDetailsSummaryDto, ProjectTypeDto } from '../../@types/shared'
import { AppointmentOrSessionParams, ValidationErrors } from '../../@types/user-defined'
import config from '../../config'
import MojDateInput from '../../forms/mojDateInput'
import paths from '../../paths'
import { AppointmentOutcomeForm, CreateAppointmentForm } from '../../services/forms/appointmentFormService'
import DateTimeFormats from '../../utils/dateTimeUtils'
import { pathWithOriginalPath } from '../../utils/utils'
import BaseAppointmentUpdatePage from './baseAppointmentUpdatePage'
import { AppointmentFormPage } from './pathMap'
import { ViewAppointmentsPage } from './viewAppointmentsPage'

interface ViewData {
  date: string
  maxDate: string
}

interface DateBody {
  date?: string
  endTime?: string
}

export default class DatePage extends BaseAppointmentUpdatePage<DateBody> {
  protected page: AppointmentFormPage = 'date'

  constructor() {
    super()
  }

  getForm(data: AppointmentOutcomeForm, body: DateBody = {}): AppointmentOutcomeForm {
    return {
      ...data,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      date: MojDateInput.toIsoDate(body.date),
    }
  }

  protected getValidationErrors(body: DateBody): ValidationErrors<DateBody> {
    const errors: ValidationErrors<DateBody> = {}

    const dateResult = MojDateInput.validate(body.date)

    if (dateResult.hasErrors === true) {
      errors.date = dateResult.error
    } else {
      const parsedDate = parse((body.date || '').trim(), 'd/M/yyyy', new Date())
      if (DateTimeFormats.dateIsInFuture(DateTimeFormats.dateObjToIsoString(parsedDate))) {
        errors.date = { text: 'The date must be today or in the past' }
      }
    }

    return errors
  }

  viewData(form: AppointmentOutcomeForm, body: DateBody = {}): ViewData {
    const maxDate = DateTimeFormats.dateObjtoUIDate(new Date(), { format: 'short' })
    if (body.date !== undefined) {
      return { date: body.date, maxDate }
    }

    if (form.date) {
      return { date: DateTimeFormats.isoDateToUIDate(form.date, { format: 'short' }), maxDate }
    }

    return { date: '', maxDate }
  }

  protected backPage(_pathData: AppointmentOrSessionParams): AppointmentFormPage {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    return undefined
  }

  protected nextPage(form?: AppointmentOutcomeForm): AppointmentFormPage {
    if (form?.options?.showRegionQuestion) {
      return 'region'
    }

    return 'choose-supervisor'
  }

  getBackPath({
    projectTypeGroup,
    formId,
    offenderSummary,
    form: {
      crn: selectedCrn,
      options,
      originalParams: { projectCode, date, crn, deliusEventNumber },
      originalPath,
    },
  }: {
    projectTypeGroup: ProjectTypeDto['group']
    formId: string
    offenderSummary?: CommonCaseDetailsSummaryDto
    form: CreateAppointmentForm
  }) {
    if (options?.showPersonQuestions) {
      if (!offenderSummary) {
        throw new Error('Back path not implemented for cases without a person selected')
      }
      const pathNamespace = projectTypeGroup === 'INDIVIDUAL' ? 'projects' : 'sessions'

      if (offenderSummary.unpaidWorkDetails.length === 1) {
        const params = { projectCode, date }
        // strictNullChecks-todo -- From initial strictNullChecks audit
        return this.pathWithFormId(paths[pathNamespace].create.findAPerson(params), formId)
      }

      const params = { projectCode, date, crn: selectedCrn }

      // strictNullChecks-todo -- From initial strictNullChecks audit
      return this.pathWithFormId(paths[pathNamespace].create.requirement(params), formId)
    }

    if (!crn || !deliusEventNumber) {
      throw new Error('Path requires a crn and deliusEventNumber when navigating back to a person')
    }

    const createAppointmentPath = config.featureFlags.chooseAppointmentTypeEnabled
      ? paths.people.createAppointment({ crn, deliusEventNumber })
      : paths.people.appointments({
          crn,
          deliusEventNumber,
          appointmentSection: ViewAppointmentsPage.defaultSection,
        })

    return pathWithOriginalPath(createAppointmentPath, originalPath)
  }
}
