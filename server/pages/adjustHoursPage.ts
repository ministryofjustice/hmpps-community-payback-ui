import { parse } from 'date-fns/parse'
import { AdjustmentReasonDto } from '../@types/shared'
import { GovUkRadioOrCheckboxOption, ValidationErrors, ViewDataWithTimeToCredit } from '../@types/user-defined'
import HoursAndMinutesInput, { ObjectWithHoursAndMinutes } from '../forms/hoursAndMinutesInput'
import MojDateInput from '../forms/mojDateInput'
import Offender from '../models/offender'
import paths from '../paths'
import { AdjustmentForm } from '../services/forms/adjustmentFormService'
import DateTimeFormats from '../utils/dateTimeUtils'
import { pathWithQuery } from '../utils/utils'
import PageWithValidation from './pageWithValidation'

type AdjustHoursBody = {
  date?: string
  reasonCode: string
} & ObjectWithHoursAndMinutes

type PageViewData = {
  date: string
  backLink: string
  heading: { title: string; caption: string }
  updatePath: string
  adjustmentOptions: AdjustmentOption[]
  maxDate: string
} & ViewDataWithTimeToCredit

type AdjustmentOption = GovUkRadioOrCheckboxOption & {
  hint: {
    html: string
  }
}

export default class AdjustHoursPage extends PageWithValidation<AdjustHoursBody> {
  protected getValidationErrors(body: AdjustHoursBody): ValidationErrors<AdjustHoursBody> {
    const errors: ValidationErrors<AdjustHoursBody> = {}

    const dateResult = MojDateInput.validate(body.date)
    const dateError = dateResult.hasErrors === true ? dateResult.error : undefined

    if (dateError) {
      errors.date = dateError
    }

    if (!dateError) {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const parsedDate = parse(body.date.trim(), 'd/M/yyyy', new Date())
      if (DateTimeFormats.dateIsInFuture(DateTimeFormats.dateObjToIsoString(parsedDate))) {
        errors.date = { text: 'The adjustment date must be today or in the past' }
      }
    }

    if (!body.reasonCode) {
      errors.reasonCode = { text: 'Select a reason' }
    }

    const timeErrors = HoursAndMinutesInput.validationErrors(body, 'time taken off')

    return {
      ...errors,
      ...timeErrors,
    }
  }

  viewData({
    offender,
    body,
    adjustmentReasons,
    deliusEventNumber,
    formData,
  }: {
    offender: Offender
    body: AdjustHoursBody
    adjustmentReasons: AdjustmentReasonDto[]
    deliusEventNumber: string
    formData?: AdjustmentForm
  }): PageViewData {
    const { name, crn } = offender

    const date =
      body?.date ||
      (formData?.adjustmentDate ? DateTimeFormats.isoDateToUIDate(formData.adjustmentDate, { format: 'short' }) : null)
    const selectedOption = body?.reasonCode || formData?.adjustmentReasonId
    const hours =
      body?.hours ||
      (formData?.minutes ? DateTimeFormats.totalMinutesToHoursAndMinutesParts(formData.minutes).hours : null)
    const minutes =
      body?.minutes ||
      (formData?.minutes ? DateTimeFormats.totalMinutesToHoursAndMinutesParts(formData.minutes).minutes : null)

    return {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      date,
      heading: { title: name, caption: crn },
      backLink: pathWithQuery(paths.people.appointments({ crn, deliusEventNumber, appointmentSection: 'upcoming' })),
      updatePath: paths.people.adjustHours.update({ crn: offender.crn, deliusEventNumber }),
      adjustmentOptions: this.getAdjustmentOptions(adjustmentReasons, selectedOption),
      // strictNullChecks-todo -- From initial strictNullChecks audit
      timeToCredit: { hours, minutes },
      maxDate: DateTimeFormats.dateObjtoUIDate(new Date(), { format: 'short' }),
    }
  }

  private getAdjustmentOptions(
    adjustmentReasons: AdjustmentReasonDto[],
    selectedOption?: AdjustHoursBody['reasonCode'],
  ): AdjustmentOption[] {
    const adjustmentReasonCodes: string[] = ['H', 'D', 'E'] as const

    // strictNullChecks-todo -- From initial strictNullChecks audit
    return adjustmentReasons
      .filter(({ deliusCode }) => adjustmentReasonCodes.includes(deliusCode))
      .map(({ name, hintText, id }) => ({
        text: name,
        value: id,
        hint: {
          html: hintText,
        },
        checked: selectedOption === id,
      }))
  }

  updatePath(crn: string, deliusEventNumber: string, originalSearch: Record<string, string>): string {
    return pathWithQuery(
      paths.people.adjustHours.update({
        crn,
        deliusEventNumber,
      }),
      originalSearch,
    )
  }
}
