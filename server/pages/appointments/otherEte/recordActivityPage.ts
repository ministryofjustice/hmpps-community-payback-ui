import { CommonUnpaidWorkDetailsDto, ContactOutcomeDto } from '../../../@types/shared'
import { IsoDate, ValidationErrors, ValidatedDataOrValidationErrors } from '../../../@types/user-defined'
import { CreateAppointmentForm } from '../../../services/forms/appointmentFormService'
import MojDateInput from '../../../forms/mojDateInput'
import DateTimeFormats from '../../../utils/dateTimeUtils'
import NotesUtils from '../../../utils/components/notesUtils'
import StartAndEndTimeQuestion, { StartAndEndTimeQuestionBody } from '../../../utils/components/startAndEndTimeQuestion'
import UnpaidWorkUtils from '../../../utils/unpaidWorkUtils'

export type RecordActivityBody = {
  date?: string
  attendanceOutcome?: string
  notes?: string
  isSensitive?: 'yes'
} & StartAndEndTimeQuestionBody

export type RecordActivityData = {
  date: IsoDate
  attendanceOutcome: string
  startTime: string
  endTime: string
  notes?: string
  isSensitive?: 'yes'
}

export type RecordActivityContext = {
  contactOutcomes: ContactOutcomeDto[]
  unpaidWorkDetails: CommonUnpaidWorkDetailsDto[]
}

export default class RecordActivityPage {
  static validate(query: RecordActivityBody): ValidatedDataOrValidationErrors<RecordActivityBody, RecordActivityData> {
    const dateResult = RecordActivityPage.validateDate(query.date)
    const { attendanceOutcome } = query
    const notesError = NotesUtils.validate(query.notes)
    const timesResult = StartAndEndTimeQuestion.validate(query)

    if (dateResult.hasErrors === true || !attendanceOutcome || notesError || timesResult.hasErrors === true) {
      const errors: ValidationErrors<RecordActivityBody> = {}
      if (dateResult.hasErrors === true) {
        errors.date = dateResult.error
      }
      if (!attendanceOutcome) {
        errors.attendanceOutcome = { text: 'Select an attendance outcome' }
      }
      if (notesError) {
        errors.notes = notesError
      }
      if (timesResult.hasErrors === true) {
        Object.assign(errors, timesResult.errors)
      }
      return { hasErrors: true, errors }
    }

    return {
      hasErrors: false,
      data: {
        date: dateResult.data.date,
        attendanceOutcome,
        startTime: timesResult.data.startTime,
        endTime: timesResult.data.endTime,
        notes: query.notes,
        isSensitive: query.isSensitive,
      },
    }
  }

  private static validateDate(date: string | undefined): ReturnType<typeof MojDateInput.validate> {
    const result = MojDateInput.validate(date)
    if (result.hasErrors === false && DateTimeFormats.dateIsInFuture(result.data.date)) {
      return { hasErrors: true, error: { text: 'Date must not be in the future' } }
    }
    return result
  }

  static viewData(
    form: CreateAppointmentForm,
    contextData: RecordActivityContext,
    query: RecordActivityBody = {},
  ): object {
    return {
      date: RecordActivityPage.dateViewValue(query, form),
      items: RecordActivityPage.outcomeItems(
        contextData.contactOutcomes,
        query.attendanceOutcome ?? form.contactOutcome?.code,
      ),
      ...StartAndEndTimeQuestion.viewData(form, query),
      requirementDetailsItems: RecordActivityPage.requirementDetailsItems(
        contextData.unpaidWorkDetails,
        form.deliusEventNumber,
      ),
      ...NotesUtils.questionItems(query, form, undefined, true),
    }
  }

  static updateFormData(
    form: CreateAppointmentForm,
    data: RecordActivityData,
    contextData: RecordActivityContext,
  ): CreateAppointmentForm {
    const contactOutcome = contextData.contactOutcomes.find(outcome => outcome.code === data.attendanceOutcome)

    return {
      ...form,
      ...NotesUtils.formData(data),
      date: data.date,
      startTime: DateTimeFormats.padTime(data.startTime),
      endTime: DateTimeFormats.padTime(data.endTime),
      contactOutcome,
    }
  }

  private static outcomeItems(contactOutcomes: ContactOutcomeDto[], selectedCode?: string) {
    return contactOutcomes.map(outcome => ({
      text: outcome.name,
      value: outcome.code,
      hint: outcome.hintText ? { text: outcome.hintText } : undefined,
      checked: outcome.code === selectedCode,
    }))
  }

  private static dateViewValue(query: RecordActivityBody, form: CreateAppointmentForm): string {
    if (query.date !== undefined) {
      return query.date
    }

    return form.date ? DateTimeFormats.isoDateToUIDate(form.date, { format: 'short' }) : ''
  }

  private static requirementDetailsItems(unpaidWorkDetails: CommonUnpaidWorkDetailsDto[], deliusEventNumber: string) {
    const requirement = unpaidWorkDetails.find(detail => detail.eventNumber === Number(deliusEventNumber))

    return requirement ? UnpaidWorkUtils.unpaidWorkHoursDetails(requirement) : undefined
  }
}
