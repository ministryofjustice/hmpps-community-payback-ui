import { ValidatedDataOrValidationErrors, ValidationErrors } from '../../@types/user-defined'
import DateTimeFormats from '../dateTimeUtils'
import HtmlUtils from '../htmlUtils'

export type StartAndEndTimeQuestionBody = {
  startTime?: string
  endTime?: string
}

export type StartAndEndTimeQuestionViewData = {
  startTime: string
  endTime: string
}

type TimeValidationResult =
  { hasErrors: false; data: { time: string } } | { hasErrors: true; error: Record<'text', string> }

export default class StartAndEndTimeQuestion {
  static viewData(
    form: StartAndEndTimeQuestionBody,
    query: StartAndEndTimeQuestionBody = {},
  ): StartAndEndTimeQuestionViewData {
    return {
      startTime: query.startTime ?? (form.startTime ? DateTimeFormats.stripTime(form.startTime) : ''),
      endTime: query.endTime ?? (form.endTime ? DateTimeFormats.stripTime(form.endTime) : ''),
    }
  }

  static getAnswerSummary(form: StartAndEndTimeQuestionBody): string {
    const { startTime, endTime } = form
    // strictNullChecks-todo -- From initial strictNullChecks audit
    const hours = DateTimeFormats.timeBetween(startTime, endTime)

    return HtmlUtils.getElementsWithContent(
      // strictNullChecks-todo -- From initial strictNullChecks audit
      [DateTimeFormats.timePeriod(startTime, endTime), `Hours credited: ${hours}`],
      'p',
    )
  }

  static validate(
    query: StartAndEndTimeQuestionBody,
  ): ValidatedDataOrValidationErrors<StartAndEndTimeQuestionBody, Required<StartAndEndTimeQuestionBody>> {
    const startTimeResult = StartAndEndTimeQuestion.validateTime(query.startTime, {
      missing: 'Enter a start time',
      invalid: 'Enter a valid start time, for example 09:00',
    })
    const endTimeResult = StartAndEndTimeQuestion.validateTime(query.endTime, {
      missing: 'Enter an end time',
      invalid: 'Enter a valid end time, for example 17:00',
    })

    if (startTimeResult.hasErrors === true || endTimeResult.hasErrors === true) {
      const errors: ValidationErrors<StartAndEndTimeQuestionBody> = {}
      if (startTimeResult.hasErrors === true) {
        errors.startTime = startTimeResult.error
      }
      if (endTimeResult.hasErrors === true) {
        errors.endTime = endTimeResult.error
      }
      return { hasErrors: true, errors }
    }

    const startTime = startTimeResult.data.time
    const endTime = endTimeResult.data.time

    if (!DateTimeFormats.timesAreOrdered(startTime, endTime)) {
      return { hasErrors: true, errors: { startTime: { text: `Start time should be before ${endTime}` } } }
    }

    return { hasErrors: false, data: { startTime, endTime } }
  }

  private static validateTime(
    time: string | undefined,
    messages: { missing: string; invalid: string },
  ): TimeValidationResult {
    if (!time) {
      return { hasErrors: true, error: { text: messages.missing } }
    }
    if (!DateTimeFormats.isValidTime(time)) {
      return { hasErrors: true, error: { text: messages.invalid } }
    }
    return { hasErrors: false, data: { time } }
  }
}
